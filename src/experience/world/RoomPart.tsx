import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { OptionalPart } from '../OptionalPart';
import { useThree } from '@react-three/fiber';
import { type Group, type Material, Texture } from 'three';

// Keep the construction order (and seeded details) identical, yielding between
// batches. Only mount the finished object so the shader pass sees all materials.
export function useRoomBuild<T>(build: (() => Generator<void, T>) | null) {
    const [result, setResult] = useState<T | null>(null);
    useEffect(() => {
        if (!build) return;
        const parts = build();
        let frame = requestAnimationFrame(advance);
        function advance() {
            try {
                const deadline = performance.now() + 6;
                do {
                    const next = parts.next();
                    if (next.done) return setResult(() => next.value);
                } while (performance.now() < deadline);
                frame = requestAnimationFrame(advance);
            } catch (error) {
                setResult(() => { throw error; });
            }
        }
        return () => cancelAnimationFrame(frame);
    }, [build]);
    return result;
}

function texturesIn(materials: Set<Material>) {
    const maps = new Set<Texture>();
    materials.forEach(material => {
        for (const value of Object.values(material)) {
            if (value instanceof Texture) maps.add(value);
        }
    });
    return Array.from(maps);
}

function Prepared({ children }: { children: ReactNode }) {
    const root = useRef<Group>(null!);
    const { gl, camera, scene } = useThree();
    const [ready, setReady] = useState(false);
    useLayoutEffect(() => {
        // Three's compileAsync keeps polling disposed materials after a route
        // change. Use the same WebGL completion flag in a cancellable frame.
        let frame = requestAnimationFrame(() => {
            const context = gl.getContext();
            const parallel = context.getExtension('KHR_parallel_shader_compile');
            const textures = texturesIn(gl.compile(root.current, camera, scene));
            const pending = gl.info.programs?.slice() ?? [];
            function advance() {
                while (parallel && pending.length && !context.isContextLost()) {
                    const { program } = pending[pending.length - 1];
                    if (program && !context.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
                        frame = requestAnimationFrame(advance);
                        return;
                    }
                    pending.pop();
                }
                // Large prints and normal maps should not all upload on the first draw.
                const map = textures.pop();
                if (!map) return setReady(true);
                gl.initTexture(map);
                frame = requestAnimationFrame(advance);
            }
            frame = requestAnimationFrame(advance);
        });
        return () => cancelAnimationFrame(frame);
    }, [gl, camera, scene]);
    return <group ref={root} visible={ready}>{children}</group>;
}

// Each boundary waits for its own GLB or maps. One slow room cannot block the rest.
export function RoomPart({ children }: { children: ReactNode }) {
    return <OptionalPart><Prepared>{children}</Prepared></OptionalPart>;
}
