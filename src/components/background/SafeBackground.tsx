import { Component, ReactNode } from "react";
import StaticBackground from "./StaticBackground";

class SafeBackground extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    // WebGL unavailable — fall back to the static gradient background.
  }

  render() {
    if (this.state.failed) return <StaticBackground />;
    return this.props.children;
  }
}

export default SafeBackground;