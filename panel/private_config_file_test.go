package main

import (
	"bytes"
	"os"
	"path/filepath"
	"runtime"
	"testing"
)

func TestReplacePrivateConfigFile(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "settings.json")
	for _, data := range [][]byte{[]byte("{\"enabled\":true}\n"), []byte("{\"enabled\":false}\n")} {
		if err := replacePrivateConfigFile(path, data); err != nil {
			t.Fatal(err)
		}
		got, err := os.ReadFile(path)
		if err != nil || !bytes.Equal(got, data) {
			t.Fatalf("settings=%q err=%v, want %q", got, err, data)
		}
		info, err := os.Stat(path)
		if err != nil {
			t.Fatal(err)
		}
		if runtime.GOOS != "windows" && info.Mode().Perm() != 0600 {
			t.Fatalf("settings permissions=%o", info.Mode().Perm())
		}
	}
	// A failed rename must not replace the target or leave a temporary file.
	blocked := filepath.Join(dir, "blocked")
	if err := os.Mkdir(blocked, 0700); err != nil {
		t.Fatal(err)
	}
	if err := replacePrivateConfigFile(blocked, []byte("new")); err == nil {
		t.Fatal("expected rename failure against a directory")
	}
	if info, err := os.Stat(blocked); err != nil || !info.IsDir() {
		t.Fatalf("destination directory was changed: %v", err)
	}
	entries, err := os.ReadDir(dir)
	if err != nil || len(entries) != 2 {
		t.Fatalf("unexpected files after replacement: %v, %v", entries, err)
	}
}
