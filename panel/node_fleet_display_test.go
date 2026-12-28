package main

import "testing"

func TestNodeFleetDisplayHealth(t *testing.T) {
	tests := []struct {
		name, health, role, want string
		reachable, planKnown     bool
		tunnels                  int
	}{
		{"unconfigured online", "down", "", "online", true, true, 0},
		{"configured role", "down", "iran", "down", true, true, 0},
		{"unreachable", "down", "", "down", false, true, 0},
		{"unknown plan", "down", "", "down", true, false, 0},
		{"configured tunnel", "down", "", "down", true, true, 1},
		{"degraded", "degraded", "", "degraded", true, true, 0},
		{"healthy", "healthy", "foreign", "healthy", true, true, 1},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := nodeFleetDisplayHealth(tt.health, tt.role, tt.reachable, tt.planKnown, tt.tunnels); got != tt.want {
				t.Fatalf("health = %q; want %q", got, tt.want)
			}
		})
	}
}
