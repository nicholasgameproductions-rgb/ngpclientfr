/* NGP experimental native geometry lighting. No canvas overlay. */
(function(){
'use strict';
function installWorldLighting(root) {
  const status={matched:0,linked:0,fallbacks:0,reason:"Waiting for compatible WebGL 2 terrain shaders"};
  root.NGP_WORLD_LIGHTING=status;
  const proto=root.WebGL2RenderingContext?.prototype;
  if(!proto){status.reason="WebGL 2 unavailable; using vanilla";return status;}
  const source=proto.shaderSource, compile=proto.compileShader, link=proto.linkProgram;
  if(!source||!compile||!link){status.reason="WebGL hooks unavailable; using vanilla";return status;}
  const patched=new WeakMap(), linked=new WeakSet();
  const defines=["COMPILE_TEXTURE_ATTRIB","COMPILE_COLOR_ATTRIB","COMPILE_LIGHTMAP_ATTRIB","COMPILE_ENABLE_TEXTURE2D","COMPILE_ENABLE_LIGHTMAP","COMPILE_ENABLE_FOG"];
  const has=(s,name)=>new RegExp("^\\s*#\\s*define\\s+"+name+"(?:\\s|$)","m").test(s);
  function rewrite(s){
    // Match the native fixed-function terrain variants, not menus, HUD, portals or item lighting.
    if(!defines.every(d=>has(s,d))||["COMPILE_ENABLE_TEX_GEN","COMPILE_ENABLE_MC_LIGHTING","COMPILE_BLEND_ADD"].some(d=>has(s,d)))return null;
    if(!/\bEAGLER_HAS_GLES_300\b/.test(s)||!s.includes("EAGLER_FRAG_COLOR = color;")||!s.includes("u_samplerLightmap")||!s.includes("v_position4f")||!s.includes("v_lightmap2f")||/\buniform\s+(?:highp\s+|mediump\s+|lowp\s+)?mat4\s+u_modelviewMat4f\b/.test(s))return null;
    const main=/\bvoid\s+main\s*\(\s*\)\s*\{/;
    const fog=/#ifdef\s+COMPILE_ENABLE_FOG\s*\n\s*vec3\s+fogPos\s*=/;
    if(!main.test(s)||!fog.test(s))return null;
    const light=`
    // Geometry-space diffuse light, using the engine's view matrix and native lightmap.
    vec3 ngpPosition = v_position4f.xyz / v_position4f.w;
    vec3 ngpCross = cross(dFdx(ngpPosition), dFdy(ngpPosition));
    float ngpArea = dot(ngpCross, ngpCross);
    vec3 ngpNormal = ngpCross * inversesqrt(max(ngpArea, 1e-12));
    if (!gl_FrontFacing) ngpNormal = -ngpNormal;
    vec3 ngpSun = normalize(mat3(u_modelviewMat4f) * vec3(0.48, 0.82, 0.32));
    float ngpDiffuse = max(dot(ngpNormal, ngpSun), 0.0);
    float ngpSky = clamp(v_lightmap2f.y, 0.0, 1.0);
    vec3 ngpSkyColor = EAGLER_TEXTURE_2D(u_samplerLightmap, vec2(0.03125, v_lightmap2f.y)).rgb;
    float ngpDay = smoothstep(0.22, 0.85, dot(ngpSkyColor, vec3(0.299, 0.587, 0.114)));
    float ngpWeight = ngpSky * ngpDay * step(1e-12, ngpArea);
    vec3 ngpTint = mix(vec3(0.78, 0.84, 0.94), vec3(1.14, 1.08, 0.96), ngpDiffuse);
    color.rgb *= mix(vec3(1.0), ngpTint, ngpWeight * 0.85);
`;
    return s.replace(main,m=>"uniform highp mat4 u_modelviewMat4f;\n"+m).replace(fog,m=>light+"\n"+m);
  }
  proto.shaderSource=function(shader,s){
    patched.delete(shader);
    let replacement=null;
    try{
      if(typeof s==="string"&&this.getShaderParameter(shader,this.SHADER_TYPE)===this.FRAGMENT_SHADER&&this.canvas?.closest?.("#game_frame"))replacement=rewrite(s);
    }catch(_){}
    if(replacement){patched.set(shader,s);status.matched++;return source.call(this,shader,replacement);}
    return source.call(this,shader,s);
  };
  function restore(gl,shader){
    const original=patched.get(shader);
    if(original===undefined)return false;
    patched.delete(shader);
    source.call(gl,shader,original);
    compile.call(gl,shader);
    status.fallbacks++;
    status.reason="Some shader variants fell back to vanilla";
    return true;
  }
  proto.compileShader=function(shader){
    compile.call(this,shader);
    if(patched.has(shader)&&!this.getShaderParameter(shader,this.COMPILE_STATUS))restore(this,shader);
  };
  proto.linkProgram=function(program){
    link.call(this,program);
    const shaders=this.getAttachedShaders(program)||[];
    if(!shaders.some(s=>patched.has(s)))return;
    if(!this.getProgramParameter(program,this.LINK_STATUS)){
      for(const shader of shaders)restore(this,shader);
      link.call(this,program);
      return;
    }
    if(!linked.has(program)){linked.add(program);status.linked++;}
    if(!status.fallbacks)status.reason="Native geometry lighting compiled and linked";
  };
  return status;
}
window.NGP_INSTALL_WORLD_LIGHTING=installWorldLighting;
})();
