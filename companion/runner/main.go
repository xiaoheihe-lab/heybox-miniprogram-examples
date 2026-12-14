package main

import (
	"bufio"
	"encoding/json"
	"os"
	"strings"
	"unicode/utf8"
)

type request struct {
	ID     string `json:"id"`
	Action string `json:"action"`
	Text   string `json:"text"`
}

type response struct {
	ID            string `json:"id"`
	Characters    int    `json:"characters,omitempty"`
	Lines         int    `json:"lines,omitempty"`
	NonemptyLines int    `json:"nonemptyLines,omitempty"`
	Error         string `json:"error,omitempty"`
}

func main() {
	scanner := bufio.NewScanner(os.Stdin)
	scanner.Buffer(make([]byte, 4096), 1024*1024)
	writer := json.NewEncoder(os.Stdout)
	for scanner.Scan() {
		var input request
		if json.Unmarshal(scanner.Bytes(), &input) != nil || input.ID == "" {
			_ = writer.Encode(response{Error: "请求格式不正确"})
			continue
		}
		if input.Action != "analyze" {
			_ = writer.Encode(response{ID: input.ID, Error: "不支持这项操作"})
			continue
		}
		lines := strings.Split(input.Text, "\n")
		nonempty := 0
		for _, line := range lines {
			if strings.TrimSpace(line) != "" {
				nonempty++
			}
		}
		_ = writer.Encode(response{
			ID: input.ID, Characters: utf8.RuneCountInString(input.Text),
			Lines: len(lines), NonemptyLines: nonempty,
		})
	}
}
