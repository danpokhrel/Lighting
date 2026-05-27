//------------------Vertex Shader------------------
const VERT_SHADER_CODE = /*glsl*/`#version 300 es

layout(std140) uniform MeshCamera {
    mat4 cameraMat;
};

layout(std140) uniform Model {
    mat4 model;
};

in vec3 position;
in vec3 normal;

out vec3 vNormal;
out vec3 vPos;

void main() {
    vNormal = normal;
    gl_Position = cameraMat * model * vec4(position, 1.0);
    vPos = (model * vec4(position, 1.0)).xyz;
}

`
//------------------Fragment Shader------------------
const FRAG_SHADER_CODE = /*glsl*/`#version 300 es
precision highp float;

uniform bool normView;
uniform bool lightEnable;
uniform vec3 lightPos;
uniform vec3 camPos;
uniform vec3 lightColor;

in vec3 vNormal;
in vec3 vPos;

out vec4 outColor;

void main(){
    if (normView){
        outColor = vec4(vNormal*0.5+0.5, 1.0);
        return;
    }
    vec3 color = vec3(0.6, 0.6, 0.6);
    if (!lightEnable){
        outColor = vec4(color, 1.0);
        return;
    }

    float I = 100.0 / pow(length(lightPos-vPos), 2.0);
    vec3 lightVec = normalize(lightPos-vPos);
    vec3 normVec = normalize(vNormal);
    float nDotL = max(dot(normVec, lightVec), 0.0);

    vec3 reflection = reflect(-lightVec, normVec);
    vec3 eye = normalize(camPos - vPos);

    float specular = pow(max(dot(eye, reflection), 0.0), 10.0);
    vec3 diffuse = lightColor * color * nDotL * 0.7;
    vec3 ambient = color * 0.2;
    color = specular + diffuse;

    I = min(I, 1.0);
    color *= I;
    color += ambient;

    outColor = vec4(color, 1.0);
}

`