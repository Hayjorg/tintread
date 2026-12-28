package main

import (
	"bufio"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"
	"time"
)

func testServer(t *testing.T) *httptest.Server {
	t.Helper()
	site := fstest.MapFS{"index.html": {Data: []byte("<html><head></head></html>")}, "game.js": {Data: []byte("//")}}
	s := httptest.NewServer(newServer(site, 8080, 8443))
	t.Cleanup(s.Close)
	return s
}

func post(t *testing.T, url, body, origin string) int {
	t.Helper()
	r, _ := http.NewRequest("POST", url, strings.NewReader(body))
	if origin != "" {
		r.Header.Set("Origin", origin)
	}
	res, err := http.DefaultClient.Do(r)
	if err != nil {
		t.Fatal(err)
	}
	res.Body.Close()
	return res.StatusCode
}

func listenRoom(t *testing.T, url string) chan string {
	t.Helper()
	res, err := http.Get(url)
	if err != nil || res.StatusCode != 200 {
		t.Fatalf("join %s: %v", url, err)
	}
	t.Cleanup(func() { res.Body.Close() })
	out := make(chan string, 10)
	go func() {
		sc := bufio.NewScanner(res.Body)
		for sc.Scan() {
			if d, ok := strings.CutPrefix(sc.Text(), "data: "); ok {
				out <- d
			}
		}
	}()
	return out
}

func TestRoomPassesMessagesToOthersOnly(t *testing.T) {
	s := testServer(t)
	tv, phone, other := listenRoom(t, s.URL+"/room/ABCD/tvtv"), listenRoom(t, s.URL+"/room/ABCD/phone"), listenRoom(t, s.URL+"/room/WXYZ/other")
	if c := post(t, s.URL+"/room/ABCD/phone", "hello", s.URL); c != 204 {
		t.Fatal("post", c)
	}
	select {
	case m := <-tv:
		if m != "hello" {
			t.Fatal(m)
		}
	case <-time.After(3 * time.Second):
		t.Fatal("the screen heard nothing")
	}
	select {
	case <-phone:
		t.Fatal("echoed to the sender")
	case <-other:
		t.Fatal("leaked to another room")
	case <-time.After(100 * time.Millisecond):
	}
}

func TestRefusals(t *testing.T) {
	s := testServer(t)
	for name, c := range map[string][2]int{
		"other site": {post(t, s.URL+"/room/ABCD/phone", "x", "https://example.com"), 403},
		"bad code":   {post(t, s.URL+"/room/abc/phone", "x", ""), 403},
		"too big":    {post(t, s.URL+"/room/ABCD/phone", strings.Repeat("x", 3000), ""), 400},
		"line break": {post(t, s.URL+"/room/ABCD/phone", "a\n\ndata: b", ""), 400},
	} {
		if c[0] != c[1] {
			t.Errorf("%s: got %d, want %d", name, c[0], c[1])
		}
	}
}

func TestPageKnowsItIsLocal(t *testing.T) {
	s := testServer(t)
	res, err := http.Get(s.URL + "/")
	if err != nil {
		t.Fatal(err)
	}
	b, _ := io.ReadAll(res.Body)
	if !strings.Contains(string(b), "TT_LOCAL = true") {
		t.Fatal(string(b))
	}
}

func TestCertificateCoversAddresses(t *testing.T) {
	c, _, err := makeCert([]string{"192.168.1.5"})
	if err != nil {
		t.Fatal(err)
	}
	if !covers(c, []string{"192.168.1.5"}) || covers(c, []string{"10.0.0.9"}) {
		t.Fatal("wrong addresses")
	}
}
