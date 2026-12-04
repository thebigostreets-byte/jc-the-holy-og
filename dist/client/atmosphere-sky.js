var s=Object.defineProperty;var c=(i,t)=>s(i,"name",{value:t,configurable:!0});import*as o from"./three.module.js";export function createAtmosphereSky(i,t,u=!1){const l={uTime:{value:0},uSunrise:{value:0},uSunDirection:{value:new o.Vector3(-.72,.34,-.61).normalize()},uOctaves:{value:u?3:4}},r=new o.ShaderMaterial({uniforms:l,side:o.BackSide,depthTest:!1,depthWrite:!1,toneMapped:!0,vertexShader:`
      varying vec3 vSkyDirection;
      void main() {
        vSkyDirection = normalize(mat3(modelMatrix) * position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,fragmentShader:`
      varying vec3 vSkyDirection;
      uniform float uTime;
      uniform float uSunrise;
      uniform vec3 uSunDirection;
      uniform int uOctaves;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise2(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
                   mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0)), f.x), f.y);
      }
      float cloudNoise(vec2 p) {
        float value = 0.0, amplitude = 0.52, total = 0.0;
        for (int i = 0; i < 4; i++) {
          if (i >= uOctaves) break;
          value += noise2(p) * amplitude;
          total += amplitude;
          p = p * 2.03 + vec2(13.7, 8.3);
          amplitude *= 0.5;
        }
        return value / total;
      }
      void main() {
        vec3 d = normalize(vSkyDirection);
        float elevation = clamp(d.y, -0.06, 1.0);
        float horizon = pow(1.0 - max(elevation, 0.0), 2.4);
        vec3 zenith = mix(vec3(0.19, 0.39, 0.72), vec3(0.18, 0.31, 0.49), uSunrise);
        vec3 haze = mix(vec3(0.73, 0.82, 0.91), vec3(1.0, 0.49, 0.27), uSunrise);
        vec3 color = mix(zenith, haze, horizon);

        vec2 cloudUv = vec2(d.x * 3.2 + d.z * 2.0, d.z * 3.7 - d.x * 2.4);
        cloudUv += vec2(uTime * 0.006, uTime * 0.0025);
        float clouds = cloudNoise(cloudUv);
        float cloudBand = smoothstep(-0.12, 0.08, elevation) * (1.0 - smoothstep(0.48, 0.78, elevation));
        float cloudShape = smoothstep(0.54, 0.73, clouds) * cloudBand;
        float cloudEdge = smoothstep(0.48, 0.64, clouds) * cloudBand;
        vec3 cloudColor = mix(vec3(0.72, 0.79, 0.86), vec3(1.0, 0.55, 0.34), uSunrise);
        color = mix(color, mix(color, cloudColor, 0.78), cloudShape);
        color = mix(color, mix(color, cloudColor * 0.76, 0.16), cloudEdge * (1.0 - cloudShape));

        float sunDot = max(dot(d, normalize(uSunDirection)), 0.0);
        float halo = pow(sunDot, 36.0) * 0.18 + pow(sunDot, 150.0) * 0.22;
        float disc = smoothstep(0.99925, 0.99972, sunDot);
        vec3 sunColor = mix(vec3(1.0, 0.88, 0.69), vec3(1.0, 0.72, 0.43), uSunrise);
        color += sunColor * (halo + disc * 2.4);

        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `}),e=new o.Mesh(new o.SphereGeometry(1,32,20),r);return e.name="Procedural moving cloud sky",e.frustumCulled=!1,e.renderOrder=-1e4,e.visible=!1,i.add(e),{setTimeOfDay(a,n){e.visible=!!a||!!n,l.uSunrise.value=a?1:0},render(a){e.visible&&(e.position.copy(t.position),e.scale.setScalar(Math.max(3e4,(t.far||9e4)*.92)),l.uTime.value=a)},dispose(){i.remove(e),e.geometry.dispose(),r.dispose()}}}c(createAtmosphereSky,"createAtmosphereSky");
