import { Component, ReactNode } from "react";

class SafeBackground extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    // WebGL unavailable — background is decorative, silently skip.
  }

  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

export default SafeBackground;