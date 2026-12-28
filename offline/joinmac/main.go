// joinmac puts the Intel and Apple Silicon builds into one universal Mac program, like Apple's lipo,
// so the download can be built on any system. Usage: joinmac OUT IN...
package main

import (
	"bytes"
	"debug/macho"
	"encoding/binary"
	"log"
	"os"
)

const alignBits = 14 // each part starts on a 16 KB page, as Apple Silicon needs

func main() {
	if len(os.Args) < 4 {
		log.Fatal("usage: joinmac OUT IN...")
	}
	var head, body bytes.Buffer
	put := func(v ...uint32) {
		for _, n := range v {
			_ = binary.Write(&head, binary.BigEndian, n)
		}
	}
	in := os.Args[2:]
	put(macho.MagicFat, uint32(len(in)))
	start := 1 << alignBits
	for _, name := range in {
		b, err := os.ReadFile(name)
		if err != nil {
			log.Fatal(err)
		}
		m, err := macho.NewFile(bytes.NewReader(b))
		if err != nil {
			log.Fatal(name, ": ", err)
		}
		put(uint32(m.Cpu), m.SubCpu, uint32(start+body.Len()), uint32(len(b)), alignBits)
		body.Write(b)
		body.Write(make([]byte, -len(b)&(1<<alignBits-1)))
	}
	head.Write(make([]byte, start-head.Len()))
	if err := os.WriteFile(os.Args[1], append(head.Bytes(), body.Bytes()...), 0o755); err != nil {
		log.Fatal(err)
	}
	f, err := macho.OpenFat(os.Args[1]) // read it back
	if err != nil {
		log.Fatal(err)
	}
	f.Close()
}
