class Game {
    constructor(tickCallback) {
        const engine = new GraphicsEngine();
        const camera = new Camera();
        const game = this;
        const gl = engine.gl;
        this.engine = engine;
        this.camera = camera;
        this.tickCallback = tickCallback;

        engine.pointLightPos = { x: 0, y: 34, z: 0 };
        const pShader = new Shader(
            gl,
            engine.compileShader(gl.VERTEX_SHADER, LVERT_SHADER_CODE),
            engine.compileShader(gl.FRAGMENT_SHADER, LFRAG_SHADER_CODE)
        );
        const pointLightMesh = new Mesh(gl, pShader, CUBE);
        const plight = new RenderObject(pointLightMesh);
        this.plight = plight;
        plight.modelMat.setTranslate(engine.pointLightPos.x, engine.pointLightPos.y, engine.pointLightPos.z);
        engine.renderObjects.push(plight);

        this.globalTime = 0;

        let frameTimes = [];
        let renderTimes = [];
        let lastTime = performance.now();
        const frameLabel = document.getElementById("FrameInfo");
        const AVG_OVER = 100;

        this.setup();

        requestAnimationFrame(_tick);
        function _tick() {
            //-------- Frame Timing --------//
            const now = performance.now();
            const deltaTime = now - lastTime;
            lastTime = now;
            frameTimes.push(deltaTime);
            if (frameTimes.length > AVG_OVER) { frameTimes.shift(); }

            //-------- Event Tick --------//
            game.globalTime += deltaTime;
            tickCallback(deltaTime);
            game.tick(deltaTime);

            //-------- Render --------//
            plight.modelMat.setTranslate(engine.pointLightPos.x, engine.pointLightPos.y, engine.pointLightPos.z);
            engine.draw(camera);

            //-------- Frame Timing --------//
            renderTimes.push(performance.now() - now);
            if (renderTimes.length > AVG_OVER) { renderTimes.shift(); }
            const fps = 1000 / average(frameTimes);
            const renderTime = average(frameTimes);
            frameLabel.innerHTML = "ms: " + renderTime.toFixed(1) + " fps: " + fps.toFixed(0);

            requestAnimationFrame(_tick);
        }
    }

    setup() {
        this.camera.position = { x: 0, y: 32, z: 0 };
        this.camera.forwardVec = normalize({ x: 1, y: 0, z: -1 });
        this.updateCanvas();

        const engine = this.engine;
        const gl = engine.gl;

        const shader = new Shader(
            gl,
            engine.compileShader(gl.VERTEX_SHADER, VERT_SHADER_CODE),
            engine.compileShader(gl.FRAGMENT_SHADER, FRAG_SHADER_CODE)
        );
        const sphere = new Mesh(gl, shader, SPHERE);
        const obj = new RenderObject(sphere);
        obj.modelMat.setTranslate(4, 31, -4);
        engine.renderObjects.push(obj);

        const mshader = new Shader(
            gl,
            engine.compileShader(gl.VERTEX_SHADER, VERT_SHADER_CODE),
            engine.compileShader(gl.FRAGMENT_SHADER, FRAG_SHADER_CODE)
        );
        const monkey = new Mesh(gl, mshader, window.MONKEY);
        const mobj = new RenderObject(monkey);
        mobj.modelMat.setTranslate(8, 29, -1);
        engine.renderObjects.push(mobj);
    }

    tick(deltaTime) {
        this.engine.voxelEngine.updateCenter(this.camera.position);
        let pos = this.engine.voxelEngine.rayCast(-1, this.camera.position, this.camera.forwardVec);
        this.engine.obj.modelMat.setTranslate(pos.x, pos.y, pos.z);

        const r = 10;
        const rx = 4;
        const ry = -3;
        const t = this.globalTime / 1000;
        const x = r * Math.cos(t) + rx;
        const z = r * Math.sin(t) + ry;
        this.engine.pointLightPos.x = x;
        this.engine.pointLightPos.z = z;
    }

    setBlock(id) {
        this.engine.voxelEngine.rayCast(id, this.camera.position, this.camera.forwardVec);
    }

    setLightColor(rgb) {
        this.engine.lightColor = rgb;
    }

    updateCanvas() {
        this.engine.resizeCanvas();
        this.camera.updateMats();
    }

    getPosition() {
        let x = this.camera.position.x.toFixed(0);
        let y = this.camera.position.y.toFixed(0);
        let z = this.camera.position.z.toFixed(0);
        return { x: x, y: y, z: z };
    }

    /**
     * @param {Number} yaw 
     * @param {Number} pitch 
     */
    mouseMove(yaw, pitch) {
        this.camera.rotateCamera(yaw, pitch);
    }

    /**
     * @param {Number} x 
     * @param {Number} y 
     * @param {Number} z 
     */
    keyMove(x, y, z) {
        this.camera.moveCamera(x, y, z);
    }

    updateNormal(isChecked) {
        this.engine.normalView = isChecked;
    }

    updateWireframe(isChecked) {
        this.engine.wireFrame = isChecked;
    }

    updateRenderDis(d) {
        this.engine.voxelEngine.updateRenderDis(d);
    }

    pauseFrustum(isChecked) {
        this.engine.voxelEngine.pauseCulling = isChecked;
    }
}

function average(array) {
    let total = 0;
    let i = 0;
    for (const x of array) {
        total += x;
        i++;
    }
    return total / i;
}