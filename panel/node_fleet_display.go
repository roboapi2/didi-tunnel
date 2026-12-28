package main

// nodeFleetDisplayHealth is a read-only overview classification. "online" is
// used only when a reachable, unconfigured server has a confirmed empty plan.
// It must never mask a real failure, a configured tunnel, or an unknown plan.
func nodeFleetDisplayHealth(health, role string, reachable, planKnown bool, tunnels int) string {
	if health == "down" && role == "" && reachable && planKnown && tunnels == 0 {
		return "online"
	}
	return health
}
