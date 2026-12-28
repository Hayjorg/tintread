package main

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/tls"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/pem"
	"math/big"
	"net"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

// tlsConfig makes this computer's own certificate. No company vouches for it, so a phone shows a warning
// the first time. The certificate is kept on disk so the phone's yes lasts, and remade if the address changes.
func tlsConfig() *tls.Config {
	var mu sync.Mutex
	var cur *tls.Certificate
	file := ""
	if d, err := os.UserConfigDir(); err == nil {
		file = filepath.Join(d, "tin-tread", "cert.pem")
	}
	if b, err := os.ReadFile(file); err == nil {
		if c, err := tls.X509KeyPair(b, b); err == nil {
			cur = &c
		}
	}
	return &tls.Config{MinVersion: tls.VersionTLS12, GetCertificate: func(*tls.ClientHelloInfo) (*tls.Certificate, error) {
		mu.Lock()
		defer mu.Unlock()
		ips := lanIPs()
		if cur != nil && covers(cur, ips) {
			return cur, nil
		}
		c, pemBytes, err := makeCert(ips)
		if err != nil {
			return nil, err
		}
		cur = c
		if file != "" && os.MkdirAll(filepath.Dir(file), 0o700) == nil {
			_ = os.WriteFile(file, pemBytes, 0o600)
		}
		return cur, nil
	}}
}

func covers(c *tls.Certificate, ips []string) bool {
	leaf, err := x509.ParseCertificate(c.Certificate[0])
	if err != nil || time.Now().After(leaf.NotAfter) {
		return false
	}
	have := map[string]bool{}
	for _, ip := range leaf.IPAddresses {
		have[ip.String()] = true
	}
	for _, ip := range ips {
		if !have[ip] {
			return false
		}
	}
	return true
}

func makeCert(ips []string) (*tls.Certificate, []byte, error) {
	key, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		return nil, nil, err
	}
	serial, err := rand.Int(rand.Reader, new(big.Int).Lsh(big.NewInt(1), 120))
	if err != nil {
		return nil, nil, err
	}
	t := &x509.Certificate{
		SerialNumber: serial,
		Subject:      pkix.Name{CommonName: "Tin Tread on this network"},
		NotBefore:    time.Now().Add(-24 * time.Hour),
		NotAfter:     time.Now().Add(397 * 24 * time.Hour), // phones refuse longer ones
		KeyUsage:     x509.KeyUsageDigitalSignature,
		ExtKeyUsage:  []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth},
		DNSNames:     []string{"localhost"},
		IPAddresses:  []net.IP{net.IPv4(127, 0, 0, 1)},
	}
	for _, ip := range ips {
		t.IPAddresses = append(t.IPAddresses, net.ParseIP(ip))
	}
	der, err := x509.CreateCertificate(rand.Reader, t, t, &key.PublicKey, key)
	if err != nil {
		return nil, nil, err
	}
	kb, err := x509.MarshalPKCS8PrivateKey(key)
	if err != nil {
		return nil, nil, err
	}
	var sb strings.Builder
	_ = pem.Encode(&sb, &pem.Block{Type: "CERTIFICATE", Bytes: der})
	_ = pem.Encode(&sb, &pem.Block{Type: "PRIVATE KEY", Bytes: kb})
	c, err := tls.X509KeyPair([]byte(sb.String()), []byte(sb.String()))
	return &c, []byte(sb.String()), err
}
