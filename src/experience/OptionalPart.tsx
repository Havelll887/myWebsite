import { Component, Suspense, type ReactNode } from 'react';

// Keep a rejected loader inside the scene graph. Let the outer scene boundary
// handle only the world itself (WebGL, the terrain, cabin shell and player).
export class OptionalPart extends Component<{ children: ReactNode }, { failed: boolean }> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    render() {
        return this.state.failed ? null : <Suspense fallback={null}>{this.props.children}</Suspense>;
    }
}
