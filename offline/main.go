// Tin Tread offline: the whole game in one program.
// It serves the game to this computer's browser and to phones on the same wifi, and passes the phones'
// button presses to the big screen. Nothing here uses the internet.
package main

import (
	"embed"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io/fs"
	"log"
	"net"
	"net/http"
	"os"
	"os/exec"
	"runtime"
	"time"
)

//go:embed all:site
var embedded embed.FS

var build = "dev"

func main() {
	port := flag.Int("port", 8080, "first port to try")
	dir := flag.String("dir", "", "serve the game from this folder instead of the built-in copy")
	noOpen := flag.Bool("no-open", false, "do not open the browser")
	flag.Parse()

	var site fs.FS
	if *dir != "" {
		site = os.DirFS(*dir)
	} else {
		site, _ = fs.Sub(embedded, "site")
	}
	if _, err := fs.Stat(site, "index.html"); err != nil {
		fail("The game files are missing from this program. Build it with offline/build.sh.")
	}

	plain, err := listen(*port)
	if err != nil {
		fail("Could not start: " + err.Error())
	}
	httpPort := plain.Addr().(*net.TCPAddr).Port
	// Phones only share their motion sensors with https pages, so the game is served that way too.
	httpsPort := 0
	secure, err := listen(httpPort + 363)
	if err == nil {
		httpsPort = secure.Addr().(*net.TCPAddr).Port
	}

	h := newServer(site, httpPort, httpsPort)
	if secure != nil {
		go func() {
			s := newHTTP(h)
			s.TLSConfig = tlsConfig()
			s.ErrorLog = log.New(discard{}, "", 0) // phones refuse the certificate once before accepting it
			_ = s.ServeTLS(secure, "", "")
		}()
	}

	home := fmt.Sprintf("http://localhost:%d/", httpPort)
	fmt.Printf("\n  Tin Tread (build %s) is running. Keep this window open while you play.\n\n", build)
	fmt.Printf("  This computer:  %s\n", home)
	ips := lanIPs()
	for _, ip := range ips {
		fmt.Printf("  Phones:         http://%s:%d/\n", ip, httpPort)
	}
	if len(ips) == 0 {
		fmt.Println("  Phones:         join a wifi network or a phone hotspot first, then open Phone setup in the game")
	}
	fmt.Print("\n  Close this window to quit.\n\n")
	if !*noOpen {
		openBrowser(home)
	}
	fail(newHTTP(h).Serve(plain).Error())
}

type discard struct{}

func (discard) Write(p []byte) (int, error) { return len(p), nil }

func newHTTP(h http.Handler) *http.Server {
	return &http.Server{Handler: h, ReadHeaderTimeout: 10 * time.Second, IdleTimeout: 2 * time.Minute}
}

// listen takes the first free port from p on, so a second copy or another program doesn't stop the game.
func listen(p int) (net.Listener, error) {
	var last error
	for i := 0; i < 20; i++ {
		l, err := net.Listen("tcp", fmt.Sprintf(":%d", p+i))
		if err == nil {
			return l, nil
		}
		last = err
	}
	return nil, errors.Join(errors.New("no free port"), last)
}

// lanIPs lists the addresses phones can reach, the one in use for the network's main route first.
func lanIPs() []string {
	out := []string{}
	main := ""
	if c, err := net.Dial("udp4", "192.0.2.1:9"); err == nil { // picks a route; sends nothing
		main = c.LocalAddr().(*net.UDPAddr).IP.String()
		c.Close()
	}
	ifs, _ := net.Interfaces()
	for _, in := range ifs {
		if in.Flags&net.FlagUp == 0 || in.Flags&(net.FlagLoopback|net.FlagPointToPoint) != 0 {
			continue
		}
		addrs, _ := in.Addrs()
		for _, a := range addrs {
			n, ok := a.(*net.IPNet)
			if !ok || n.IP.To4() == nil {
				continue
			}
			if s := n.IP.String(); s == main { // some school and office wifi hands out public addresses
				out = append([]string{s}, out...)
			} else if n.IP.IsPrivate() {
				out = append(out, s)
			}
		}
	}
	return out
}

func openBrowser(url string) {
	var c *exec.Cmd
	switch runtime.GOOS {
	case "darwin":
		c = exec.Command("open", url)
	case "windows":
		c = exec.Command("rundll32", "url.dll,FileProtocolHandler", url)
	default:
		c = exec.Command("xdg-open", url)
	}
	if c.Start() == nil {
		go func() { _ = c.Wait() }()
	}
}

func fail(msg string) {
	fmt.Println("\n  " + msg)
	if runtime.GOOS == "windows" { // keep the window open long enough to read
		time.Sleep(20 * time.Second)
	}
	os.Exit(1)
}

func writeJSON(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	_ = json.NewEncoder(w).Encode(v)
}
