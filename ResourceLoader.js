// ---------- WASM ---------- //
import init, { VoxelChunk } from "./Scene/voxel_engine/pkg/voxel_engine.js";
await init();
window.WASM = { VoxelChunk };

// ---------- Textures ---------- // 
const dir = "./Assets/Blocks/";
const urls = ["dirt.png", "grass.png", "stone.png", "stone_grass.png", "water.png"];
window.blockTextures = [];
for (let url of urls) {
    const img = new Image();
    img.src = dir.concat(url);
    await img.decode();
    window.blockTextures.push(img);
    window.bTexWidth = img.width;
    window.bTexHeight = img.height;
}

// ---------- OBJ Model ---------- //
const objDir = "./Assets/monkey.obj";
const MONKEY = await loadOBJ(objDir);
window.MONKEY = MONKEY;

main();

async function loadOBJ(url) {
    const text = await fetch(url).then(r => r.text());

    const positions = [];
    const uvs = [];
    const normals = [];

    const finalPositions = [];
    const finalUVs = [];
    const finalNormals = [];

    const lines = text.split('\n');

    for (const line of lines) {
        const parts = line.trim().split(/\s+/);

        if (parts[0] === 'v') {
            positions.push([
                parseFloat(parts[1]),
                parseFloat(parts[2]),
                parseFloat(parts[3]),
            ]);
        }

        else if (parts[0] === 'vt') {
            uvs.push([
                parseFloat(parts[1]),
                parseFloat(parts[2]),
            ]);
        }

        else if (parts[0] === 'vn') {
            normals.push([
                parseFloat(parts[1]),
                parseFloat(parts[2]),
                parseFloat(parts[3]),
            ]);
        }

        else if (parts[0] === 'f') {
            // triangulated faces only
            for (let i = 1; i <= 3; i++) {
                const [v, vt, vn] = parts[i]
                    .split('/')
                    .map(x => parseInt(x) - 1);

                finalPositions.push(...positions[v]);

                if (vt >= 0)
                    finalUVs.push(...uvs[vt]);

                if (vn >= 0)
                    finalNormals.push(...normals[vn]);
            }
        }
    }

    return {
        positions: new Float32Array(finalPositions),
        uvs: new Float32Array(finalUVs),
        normals: new Float32Array(finalNormals),
    };
}