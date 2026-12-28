package main

import (
	"bytes"
	"fmt"
	"io"
	"io/fs"
	"net/http"
	"net/url"
	"regexp"
	"sync"
	"time"
)

const (
	maxPeople = 8    // per room, like the online relay
	maxRooms  = 32   // a home needs one
	maxBytes  = 2048 // per message, like the online relay
)

var codeRE = regexp.MustCompile(`^[A-Z]{4}$`)
var idRE = regexp.MustCompile(`^[a-z0-9]{4,20}$`)

// hub passes each message to everyone else in the same room. Messages come in by POST and go out as
// server-sent events: plain web requests, which phones allow on a page whose certificate was accepted by hand.
type hub struct {
	mu    sync.Mutex
	rooms map[string]map[string]chan []byte
}

func (h *hub) join(code, id string) (chan []byte, bool) {
	h.mu.Lock()
	defer h.mu.Unlock()
	r := h.rooms[code]
	if r == nil {
		if len(h.rooms) >= maxRooms {
			return nil, false
		}
		r = map[string]chan []byte{}
		h.rooms[code] = r
	}
	if old, ok := r[id]; ok { // the same page reconnecting
		close(old)
	} else if len(r) >= maxPeople {
		return nil, false
	}
	c := make(chan []byte, 64)
	r[id] = c
	return c, true
}

func (h *hub) leave(code, id string, c chan []byte) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if r := h.rooms[code]; r != nil && r[id] == c {
		delete(r, id)
		if len(r) == 0 {
			delete(h.rooms, code)
		}
	}
}

func (h *hub) send(code, from string, msg []byte) {
	h.mu.Lock()
	defer h.mu.Unlock()
	for id, c := range h.rooms[code] {
		if id == from {
			continue
		}
		select {
		case c <- msg:
		default: // a stuck phone misses updates instead of holding up the game
		}
	}
}

func newServer(site fs.FS, httpPort, httpsPort int) http.Handler {
	h := &hub{rooms: map[string]map[string]chan []byte{}}
	files := http.FileServer(http.FS(site))
	mux := http.NewServeMux()

	mux.HandleFunc("GET /lan.json", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, map[string]any{"ips": lanIPs(), "http": httpPort, "https": httpsPort})
	})
	mux.HandleFunc("GET /room/{code}/{id}", func(w http.ResponseWriter, r *http.Request) {
		code, id := r.PathValue("code"), r.PathValue("id")
		fl, ok := w.(http.Flusher)
		if !ok || !codeRE.MatchString(code) || !idRE.MatchString(id) {
			http.Error(w, "bad room", http.StatusBadRequest)
			return
		}
		c, ok := h.join(code, id)
		if !ok {
			http.Error(w, "room full", http.StatusTooManyRequests)
			return
		}
		defer h.leave(code, id, c)
		w.Header().Set("Content-Type", "text/event-stream")
		w.Header().Set("Cache-Control", "no-store")
		fmt.Fprint(w, "retry: 500\n\n")
		fl.Flush()
		beat := time.NewTicker(15 * time.Second)
		defer beat.Stop()
		for {
			select {
			case <-r.Context().Done():
				return
			case <-beat.C:
				fmt.Fprint(w, ":\n\n")
			case m, ok := <-c:
				if !ok {
					return
				}
				fmt.Fprintf(w, "data: %s\n\n", m)
			}
			fl.Flush()
		}
	})
	mux.HandleFunc("POST /room/{code}/{id}", func(w http.ResponseWriter, r *http.Request) {
		code, id := r.PathValue("code"), r.PathValue("id")
		if !codeRE.MatchString(code) || !idRE.MatchString(id) || !sameOrigin(r) {
			http.Error(w, "forbidden", http.StatusForbidden)
			return
		}
		b, err := io.ReadAll(http.MaxBytesReader(w, r.Body, maxBytes))
		if err != nil || bytes.ContainsAny(b, "\r\n") {
			http.Error(w, "bad message", http.StatusBadRequest)
			return
		}
		h.send(code, id, b)
		w.WriteHeader(http.StatusNoContent)
	})
	mux.HandleFunc("GET /", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-cache")
		if r.URL.Path != "/" {
			files.ServeHTTP(w, r)
			return
		}
		page, err := fs.ReadFile(site, "index.html")
		if err != nil {
			http.NotFound(w, r)
			return
		}
		// tells the game that this program is serving it, so it pairs phones here and not online
		page = bytes.Replace(page, []byte("<head>"), []byte("<head>\n<script>window.TT_LOCAL = true;</script>"), 1)
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = w.Write(page)
	})
	return mux
}

// sameOrigin keeps other websites open on this network from pressing buttons in the game.
func sameOrigin(r *http.Request) bool {
	o := r.Header.Get("Origin")
	if o == "" {
		return true
	}
	u, err := url.Parse(o)
	return err == nil && u.Host == r.Host
}
