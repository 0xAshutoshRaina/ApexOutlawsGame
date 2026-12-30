import { T, camera } from './device.js';

// A single linear-HDR pass keeps the HUD sharp and reads the scene depth before bloom.
function lensPass(ShaderPass) {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      tDepth: { value: null },
      speedBlur: { value: 0 },
      clipRange: { value: new T.Vector2(camera.near, camera.far) },
      sunUV: { value: new T.Vector2() },
      focalLength: { value: 1 }
    },
    vertexShader: `varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D tDiffuse,tDepth;
      uniform float speedBlur,focalLength;
      uniform vec2 clipRange,sunUV;
      float eyeDepth(vec2 uv){
        float z=texture2D(tDepth,uv).r;
        return clipRange.x*clipRange.y/(clipRange.y-z*(clipRange.y-clipRange.x));
      }
      // Opposite slopes cancel on flat pavement but reinforce in concave corners.
      float horizon(vec2 stepUV,float z,float radius){
        float dz=z-eyeDepth(vUv+stepUV);
        return dz*inversesqrt(radius*radius+dz*dz)*(1.-smoothstep(.32,1.2,abs(dz)));
      }
      float occlusion(float z){
        if(z>65.)return 1.;
        float ao=0.;
        for(int i=0;i<5;i++){
          float angle=float(i)*1.257;
          float r=.042+.044*float(i);
          vec2 stepUV=vec2(cos(angle)*.5625,sin(angle))*r*focalLength/z;
          ao+=max(0.,horizon(stepUV,z,r)+horizon(-stepUV,z,r)-.11);
        }
        return 1.-min(.49,ao*.102)*(1.-smoothstep(27.,65.,z));
      }
      void main(){
        vec2 delta=vUv-vec2(.5,.55);
        float edge=smoothstep(.16,.58,length(delta));
        float z=eyeDepth(vUv);
        float blur=speedBlur*edge*smoothstep(1.6,4.4,z);
        vec3 rgb=texture2D(tDiffuse,vUv).rgb;
        if(blur>.001){
          for(int i=1;i<=7;i++){
            rgb+=texture2D(tDiffuse,vUv-delta*blur*float(i)*.011).rgb;
          }
          rgb*=.125;
        }
        rgb*=occlusion(z);
        vec2 ray=sunUV-vUv;
        float falloff=1.-smoothstep(.01,.51,length(ray*vec2(1.77778,1.)));
        if(falloff>0. && sunUV.x>0. && sunUV.x<1.){
          float light=0.;
          for(int i=1;i<=10;i++){
            vec2 uv=vUv+ray*(float(i)*.088);
            light+=smoothstep(230.,680.,eyeDepth(uv));
          }
          rgb+=vec3(1.,.51,.19)*light*.016*falloff*smoothstep(2.,20.,z);
        }
        // Limit specular fireflies before bloom, preserving saturated lamp colors.
        float luminance=dot(rgb,vec3(.2126,.7152,.0722));
        float excess=max(luminance-1.35,0.);
        if(excess>0.)rgb*=(1.35+excess/(1.+excess*.84))/luminance;
        float shade=1.-smoothstep(.045,.44,luminance);
        rgb=mix(rgb*vec3(1.033,1.,.972),rgb*vec3(.98,1.02,1.093),shade);
        rgb*=1.-.156*smoothstep(.32,.712,length(vUv-.5));
        gl_FragColor=vec4(rgb,1.);
      }`
  });
}

export { lensPass };
