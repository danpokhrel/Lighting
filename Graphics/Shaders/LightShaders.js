//------------------Vertex Shader------------------
const LVERT_SHADER_CODE = /*glsl*/`#version 300 es

layout(std140) uniform MeshCamera {
    mat4 cameraMat;
};

layout(std140) uniform Model {
    mat4 model;
};

in vec3 position;
in vec3 normal;

void main() {
    gl_Position = cameraMat * model * vec4(position, 1.0);
}

`
//------------------Fragment Shader------------------
const LFRAG_SHADER_CODE = /*glsl*/`#version 300 es
precision highp float;

uniform bool normView;
uniform vec3 lightPos;
uniform vec3 camPos;
uniform vec3 lightColor;

in vec3 vNormal;
in vec3 vPos;

out vec4 outColor;

void main(){
    outColor = vec4(lightColor, 1.0);
}

`