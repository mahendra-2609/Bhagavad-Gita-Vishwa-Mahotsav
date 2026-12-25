// Loads the sculpted meshes and gives them their bronze, stone, cloth and gem surfaces.
import * as THREE from 'three';

export function decode(m) {
  const s = atob(m.d), b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  const v = m.v, g = new THREE.BufferGeometry(), a = b.buffer;
  const q = new Uint16Array(a, 0, v * 4), pos = new Float32Array(v * 3);
  for (let i = 0; i < v; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = m.lo[k] + q[i * 4 + k] / 65535 * (m.hi[k] - m.lo[k]);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(a, v * 8, v * 4), 4, true));
  g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(a, v * 12, v * 4), 4, true));
  g.setAttribute('surf', new THREE.BufferAttribute(new Uint8Array(a, v * 16, v * 4), 4, true));
  g.setIndex(new THREE.BufferAttribute(m.big ? new Uint32Array(a, v * 20, m.i) : new Uint16Array(a, v * 20, m.i), 1));
  return g;
}

// One material for every sculpture. Colour, metalness, roughness and cavity shading come from the mesh.
export function sculptMaterial(opt = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 1, envMapIntensity: opt.env ?? 1, side: opt.side ?? THREE.FrontSide });
  m.userData.u = { uTime: { value: 0 }, uFade: { value: 0 }, uCharge: { value: 0 }, uRim: { value: opt.rim ?? 1 }, uLip: { value: new THREE.Color(...(opt.face === 1 ? [.16, .05, .09] : [.16, .03, .02])) }, uRimCol: { value: new THREE.Color(1, .55, .28) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 tint, surf; varying vec4 vTint, vSurf; varying vec3 vObj; uniform float uTime,uCharge;
      ${opt.army ? 'attribute vec4 aWho; varying float vWho;' : ''}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal);')
      .replace('#include <begin_vertex>', `vec3 transformed = position; vTint=tint; vSurf=surf; vObj=position;
      ${opt.army ? `vWho=aWho.z; { float ph=uTime*aWho.y+aWho.x; float r=uCharge;
        float leg=smoothstep(.95,.2,position.y); float side=sign(position.x+.001);
        transformed.z+=leg*sin(ph)*side*.32*r*(1.-step(2.,aWho.w));
        transformed.y+=(abs(sin(ph))*.09*r)*(1.+aWho.w*.2); transformed.z+=position.y*.10*r; }` : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vTint, vSurf; varying vec3 vObj; uniform float uFade,uRim; uniform vec3 uRimCol,uLip; ${opt.army ? 'varying float vWho;' : ''}
      float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <map_fragment>', `
      vec4 tn=clamp(vTint,0.,1.); float cav=tn.a, wear=vn(vObj*${opt.army ? '3.' : '9.'})*.6+vn(vObj*${opt.army ? '9.' : '41.'})*.4;
      ${opt.army ? '' : 'if(uFade>0.&&vn(vObj*7.)*.75+vn(vObj*31.)*.25<uFade) discard;'}
      vec3 tc=pow(tn.rgb,vec3(2.2)); tc*=mix(.72,1.14,wear);
      float metalK=clamp(vSurf.r,0.,1.); tc=mix(tc*mix(vec3(.16,.13,.12),vec3(.10,.17,.15),metalK*step(.9,metalK)),tc,smoothstep(.12,.82,cav));
      ${opt.face ? `
      if(vObj.z>.03&&vSurf.b<.11){ vec2 f=vec2(abs(vObj.x),vObj.y); vec3 sk=tc;
        float lp=smoothstep(.0016,-.0016,length((f-vec2(.0,-.0672-f.x*f.x*6.))/vec2(1.,.36+.1*smoothstep(0.,.02,f.x)))-.0275); lp*=smoothstep(-.081,-.079,f.y)*smoothstep(-.0575,-.0595,f.y+f.x*.05);
        tc=mix(tc,sk*.35+uLip,lp*.8); tc*=1.-.55*lp*smoothstep(.0013,.0,abs(f.y+.0685-f.x*f.x*9.));
        float u=(f.x-.0325)/.0185; float ey=f.y+.0005-.06*(f.x-.0325); float up=.0052*(1.-u*u), lo=-.0062*(1.-u*u);
        float in_=step(abs(u),1.)*smoothstep(-.0004,.0004,up-ey)*smoothstep(-.0004,.0004,ey-lo);
        float ir=length(vec2(f.x-.0325,ey+.0006)); vec3 eye=mix(vec3(.012,.008,.008),vec3(.78,.72,.64),smoothstep(.0056,.0062,ir)); eye=mix(eye,vec3(1.),smoothstep(.0012,.0007,length(vec2(vObj.x-sign(vObj.x)*.0325-.0016,ey-.0012))));
        eye*=.55+.45*smoothstep(.0052,.0005,ey);
        tc=mix(tc,eye,in_); float lash=step(abs(u),1.16)*smoothstep(.0011,.0004,abs(ey-up*1.02+max(0.,abs(u)-1.)*.01)); lash=max(lash,step(abs(u),1.)*smoothstep(.0007,.0002,abs(ey-lo))*.7); tc=mix(tc,vec3(.006),lash);
        float b=(f.x-.0105)/.05; float bt=clamp(b,0.,1.); float by=mix(mix(.024,.044,bt),mix(.044,.02,bt),bt)+.001; float bw=.0026*(1.-b*.75); tc=mix(tc,vec3(.008),step(0.,b)*step(b,1.)*smoothstep(bw,bw*.55,abs(f.y-by))*.95);
        ${opt.face === 1 ? 'float tk=smoothstep(.0021,.0014,abs(f.x-.0062-.0025*smoothstep(.03,.06,f.y)))*step(.031,f.y)*step(f.y,.09); tk=max(tk,smoothstep(.0021,.0014,length(vec2(max(f.x-.0062,0.),f.y-.031)))); tk=max(tk,smoothstep(.0005,-.0005,length(vec2(f.x*2.2,f.y-.02))-.008)); tc=mix(tc,vec3(.9,.42,.08),tk);' : 'float tk=smoothstep(.0028*smoothstep(.075,.03,f.y)+.0012,.0004,f.x)*step(.026,f.y)*step(f.y,.074); tc=mix(tc,vec3(.5,.03,.02),tk);'}
      }` : ''}
      ${opt.army ? 'tc=mix(tc,tc*vec3(.62,.72,.95),step(.5,vWho)*.7);' : ''}
      diffuseColor.rgb=tc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vSurf.g+(wear-.5)*.22+(1.-cav)*.25,.08,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalK*mix(.7,1.,cav);')
      .replace('#include <opaque_fragment>', `float occ=mix(.25,1.,cav); outgoingLight*=occ;
      float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,.999),3.); outgoingLight+=uRimCol*fr*uRim*.35*occ*(.3+tc*2.5);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'sculpt' + (opt.army ? 1 : 0) + (opt.face || 0);
  return m;
}
