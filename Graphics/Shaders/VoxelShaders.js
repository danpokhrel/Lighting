//------------------Vertex Shader------------------
const VERT_VOXEL_SHADER = /*glsl*/`#version 300 es

layout(std140) uniform Camera {
    mat4 cameraMat;
};

layout(std140) uniform Chunk {
    mat4 modelMat;
};

// Packed Bytes
in uint voxelData;

flat out uint vTexIndex;

out vec2 vUV;
out vec3 vNormal;
out vec3 vPos;
out float vAO;

/**
 * bits  0–5   = x (6 bits)
 * bits  6–11   = y (6 bits)
 * bits 12–17  = z (6 bits)
 * bits 18–20  = face direction (3 bits)
 * bits 21–25  = texture index (5 bits)
 * bits 26–27  = ambient occlusion (2 bits)
 * bits 28–31  = unused / future (4 bits)
 */
void decode(uint d, out vec3 pos, out uint face, out uint tex, out uint ao) {
    pos = vec3(
        float(d & 63u),
        float((d >> 6u) & 63u),
        float((d >> 12u) & 63u)
    );

    face = (d >> 18u) & 7u;
    tex  = (d >> 21u) & 31u;
    ao = (d >> 26u) & 3u;
}

vec2 uvLUT[6] = vec2[6](
    vec2(1,1),
    vec2(1,0),
    vec2(0,1),
    vec2(0,1),
    vec2(1,0),
    vec2(0,0)
);

vec2 getVertexUV(uint vertexIdx, uint face) {
    uint idx = vertexIdx % 6u;
    return uvLUT[idx];
}

/* ---------------------------
   3x2 texture atlas mapping
   Layout:
   Top   Front  Right
   Bottom Back   Left
----------------------------*/
vec2 getAtlasOffset(uint face) {
    if (face == 0u) return vec2(2.0, 1.0); // +X (Left)
    if (face == 1u) return vec2(2.0, 0.0); // -X (Right)
    if (face == 2u) return vec2(0.0, 0.0); // +Y (Top)
    if (face == 3u) return vec2(0.0, 1.0); // -Y (Bottom)
    if (face == 4u) return vec2(1.0, 0.0); // +Z (Front)
    return vec2(1.0, 1.0);                 // -Z (Back)
}

vec2 getFaceUV(uint face, vec2 uv) {
    vec2 tileSize = vec2(1.0 / 3.0, 1.0 / 2.0);

    vec2 offset = getAtlasOffset(face);

    return offset * tileSize + uv * tileSize;
}

vec3 getFaceNorm(uint face) {
    if (face == 0u) return vec3(1.0, 0.0, 0.0); // +X (Left)
    if (face == 1u) return vec3(-1.0, 0.0, 0.0); // -X (Right)
    if (face == 2u) return vec3(0.0, 1.0, 0.0); // +Y (Top)
    if (face == 3u) return vec3(0.0, -1.0, 0.0); // -Y (Bottom)
    if (face == 4u) return vec3(0.0, 0.0, 1.0); // +Z (Front)
    return vec3(0.0, 0.0, -1.0);                 // -Z (Back)
}

void main() {
    vec3 position;
    uint face;
    uint tex;
    uint ao;

    decode(voxelData, position, face, tex, ao);

    vTexIndex = tex;
    vAO = (float(ao)/3.0) * 0.8;

    vec2 uv = getVertexUV(uint(gl_VertexID), face);
    vUV = getFaceUV(face, uv);

    vNormal = getFaceNorm(face);

    gl_Position = cameraMat * modelMat * vec4(position, 1.0);
    // world space position
    vPos = (modelMat * vec4(position, 1.0)).xyz;
}

`
//------------------Fragment Shader------------------
const FRAG_VOXEL_SHADER = /*glsl*/`#version 300 es
precision mediump float;
precision mediump sampler2DArray;

uniform bool normView;
uniform bool lightEnable;
uniform vec3 lightPos;
uniform vec3 camPos;
uniform vec3 lightColor;

uniform sampler2DArray textureArray;
flat in uint vTexIndex;

in vec2 vUV;
in vec3 vNormal;
in vec3 vPos;
in float vAO;

out vec4 outColor;

vec3 spotPos = vec3(50, 60, -60);
vec3 spotDir = normalize(vec3(2, -1, 0));
float innerCutOff = cos(radians(5.));
float outerCutOff = cos(radians(30.));

void main(){
    if (normView){
        outColor = vec4(vNormal*0.5+0.5, 1.0);
        return;
    }
    vec3 color = texture(textureArray, vec3(vUV, float(vTexIndex))).rgb;
    color *= 1.0-vAO;

    if (!lightEnable){
        outColor = vec4(color, 1.0);
        return;
    }

    float depth = gl_FragCoord.z / gl_FragCoord.w;
    float fogFactor = exp(-0.001 * depth);
    vec3 fogColor = vec3(0.2, 0.5, 1.0);
    color = mix(fogColor, color, fogFactor);

    float I = 100.0 / pow(length(lightPos-vPos), 2.0);
    vec3 lightVec = normalize(lightPos-vPos);
    vec3 normVec = normalize(vNormal);
    float nDotL = max(dot(normVec, lightVec), 0.0);

    vec3 reflection = reflect(-lightVec, normVec);
    vec3 eye = normalize(camPos - vPos);

    float specular = pow(max(dot(eye, reflection), 0.0), 10.0) * 0.5;
    vec3 diffuse = lightColor * color * nDotL * 0.7;
    vec3 ambient = color * 0.2;

    I = min(I, 1.0);
    diffuse *= I;
    specular *= I;
    
    vec3 toLight = normalize(spotPos - vPos);
    float snDotL = max(dot(normVec, toLight), 0.0);
    vec3 sdiffuse = lightColor * color * snDotL;
    vec3 sreflection = reflect(-toLight, normVec);
    float sspecular = pow(max(dot(eye, sreflection), 0.0), 10.0) * 0.5;

    float theta = dot(toLight, normalize(-spotDir));
    float epsilon = innerCutOff - outerCutOff;
    float intensity = clamp(
        (theta - outerCutOff) / epsilon,
        0.0,
        1.0
    );
    sdiffuse *= intensity;
    sspecular *= intensity;
    color = specular + diffuse + sspecular + sdiffuse + ambient;

    outColor = vec4(color, 1.0);
}

`