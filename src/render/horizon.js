import { T, mat } from './device.js';
import { touch } from '../state.js';
import { PI, sin, cos, abs, randomSource, mix } from '../config.js';
import { mesh, group } from './geometry.js';
import { fractal, pixels } from './textures.js';

// Two closed height fields surround the track so the same ridges appear in the mirrors.
function ridge(foothills, sample) {
  const columns = touch ? 768 : 1536,
    rows = foothills ? 10 : 23;
  const positions = [],
    uv = [],
    indices = [];
  for (let row = 0; row <= rows; row++) {
    const t = 1 - (1 - row / rows) ** 1.4;
    for (let col = 0; col <= columns; col++) {
      const u = col / columns,
        a = (u * 2 - 1) * PI;
      const drift = (1 - t) * (0.011 * sin(14 * a) + 0.014 * cos(5 * a));
      const x = (u + drift) * 4 + (foothills ? 0.27 : 0);
      const wash = sample(x * 2, 0.24 + 0.22 * t);
      const spur = sample(x * 6 - 0.012 * wash, 0.52 + t * 0.1);
      const ridge = sample(x + 0.022 * wash, 0.8 - t * 0.16);
      const peak = Math.max(0, 1 - abs(a - 0.12 + (1 - t) * 0.11) / 0.265);
      const summit = 69 + 64 * peak + 14 * cos(a * 9 - 0.7) + 11 * sin(a * 17);
      const folds = 53 * ridge + 30 * wash - 29 * abs(spur) + 9 * sample(40 * u, t * 0.49);
      const altitude = foothills ? 31 + 14 * sin(11 * a) + 0.73 * folds : summit + folds;
      const r = (foothills ? 331 + 75 * t : 427 + 116 * t) + 31 * wash + 8 * spur;
      positions.push(r * sin(a), mix(-66, altitude, t), -r * cos(a));
      uv.push((u + drift) * 34, t * 2.6);
      if (col && row) {
        const i = row * (columns + 1) + col;
        indices.push(i - columns - 2, i - columns - 1, i - 1, i - 1, i - columns - 1, i);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function createHorizon(sky, sunDirection, backdrop) {
  const range = group(sky);
  const n = touch ? 256 : 512;
  const field = fractal(n, randomSource(385), 0.59);
  const cloudMap = pixels(n, (i) => [128 + field[i] * 151, 0, 0]);
  function sample(u, v) {
    const x = (u - Math.floor(u)) * n,
      y = (v - Math.floor(v)) * n;
    const col = Math.floor(x),
      row = Math.floor(y);
    const at = (i, j) => field[(j % n) * n + (i % n)];
    return mix(
      mix(at(col, row), at(col + 1, row), x - col),
      mix(at(col, row + 1), at(col + 1, row + 1), x - col),
      y - row
    );
  }
  const uniforms = {
    clouds: { value: cloudMap },
    rock: { value: mat.rock.map },
    sunDir: { value: sunDirection },
    palette: { value: [new T.Color(), new T.Color(), new T.Color()] },
    daylight: { value: 1 },
    haze: { value: new T.Color() },
    snowLine: { value: 100 }
  };
  const skyMat = new T.ShaderMaterial({
    uniforms,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec3 dir;
      uniform sampler2D clouds;
      uniform vec3 sunDir,palette[3];
      uniform float daylight;
      void main(){
        vec3 d=normalize(dir);
        float h=max(0.,d.y), r=distance(d,sunDir);
        vec3 col=mix(palette[0]*1.58,palette[1],smoothstep(.01,.36,h));
        col=mix(col,palette[2],smoothstep(.2,.67,h));
        vec2 uv=d.xz*vec2(.29,.46)/(h+.056);
        float base=texture2D(clouds,uv).r;
        float wisps=texture2D(clouds,uv*3.1+.31).r-.5;
        float density=base+.34*wisps+.087*(texture2D(clouds,uv*9.).r-.5);
        float shade=texture2D(clouds,uv+vec2(.007,.016)).r-base;
        float veil=smoothstep(.502,.753,density)*smoothstep(.01,.25,h);
        vec3 tint=mix(palette[0]*1.54,palette[2]*1.22,smoothstep(.51,.875,density+.46*shade));
        float rim=max(0.,-shade)*smoothstep(.41,.59,density);
        col=mix(col,tint,veil*.86)+palette[0]*rim*(.28+.3/(r+.085));
        col*=daylight;
        vec3 disk=mix(vec3(.62,.81,1.),vec3(1.,.561,.205),daylight);
        float glow=daylight*(.054/(r+.078)+.57*exp(-r*15.));
        float core=4.45*(1.-smoothstep(.031,.034,r));
        gl_FragColor=vec4(col+disk*(glow+core)*(1.-.72*veil),1.);
      }`
  });
  const dome = mesh(sky, backdrop?.SkyDome.geometry ?? new T.SphereGeometry(780, 48, 32), skyMat);
  dome.renderOrder = -5;
  const mountain = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 slope,point;
      varying vec2 st;
      void main(){
        point=position; slope=normal; st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D clouds,rock;
      uniform vec3 sunDir,haze;
      uniform float daylight,snowLine;
      varying vec3 slope,point;
      varying vec2 st;
      void main(){
        vec3 n=normalize(slope);
        float nearRange=1.-smoothstep(411.,455.,length(point.xz));
        float detail=texture2D(clouds,st*vec2(2.4,1.)).r-.5;
        float crag=texture2D(rock,st*vec2(1.7,1.25)).r;
        float ice=smoothstep(snowLine-6.,snowLine+6.,point.y+36.*detail+27.*n.y+39.*crag);
        float light=clamp(.19+.45*n.y-.39*n.x+.38*dot(n,sunDir)+.78*crag+.38*detail,0.,1.);
        vec3 stone=mix(vec3(.048,.064,.123),vec3(.259,.199,.205),light);
        vec3 snow=mix(vec3(.199,.254,.39),vec3(1.13,1.02,.945),light);
        vec3 land=mix(stone,snow,ice)*(.68+.42*light);
        land*=mix(1.,.53,nearRange)*mix(.12,1.,daylight);
        float altitude=smoothstep(-15.,124.,point.y+12.*detail);
        float distanceFog=mix(.79,.18,altitude)-nearRange*.32;
        float air=pow(max(dot(normalize(point),sunDir),0.),21.);
        vec3 mist=haze*(.52+.37*air)*mix(.38,1.,daylight);
        vec3 ridge=mix(land,mist,distanceFog)+air*vec3(.145,.079,.042)*daylight;
        float valley=1.-smoothstep(-3.,66.,point.y+detail*12.);
        gl_FragColor=vec4(mix(ridge,haze,valley*mix(.62,.93,daylight)),1.);
      }`
  });
  const distant = mesh(range, backdrop?.Summits.geometry ?? ridge(false, sample), mountain);
  const hills = mesh(range, backdrop?.Foothills.geometry ?? ridge(true, sample), mountain);
  const setWeather = (route) => {
    if (backdrop) {
      hills.geometry = (route.biome === 'desert' ? backdrop.Mesas : backdrop.Foothills).geometry;
      distant.scale.y = { coast: 1, forest: 0.9, desert: 0.62, alpine: 1.32, city: 0.7 }[route.biome];
    }
    route.sky.forEach((color, i) => uniforms.palette.value[i].setHex(color));
    uniforms.daylight.value = route.biome === 'city' ? 0.155 : 1;
    uniforms.snowLine.value = route.biome === 'alpine' ? 58 : route.biome === 'desert' ? 146 : 114;
    uniforms.haze.value.setHex(route.fog);
  };
  return { dome, range, setWeather };
}
