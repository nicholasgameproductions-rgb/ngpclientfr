/* NGP experimental native geometry lighting. No canvas overlay. */
(function(){
'use strict';
function installWorldLighting(root) {
  if(root.NGP_WORLD_LIGHTING?.revision===2)return root.NGP_WORLD_LIGHTING;
  const status={revision:2,matched:0,linked:0,fallbacks:0,seen:0,reason:"Waiting for compatible WebGL 2 terrain shaders"};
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
    // Split the native lightmap into sky and block contributions before shading the face.
    vec3 ngpPosition = v_position4f.xyz / (abs(v_position4f.w) > 1e-6 ? v_position4f.w : 1.0);
    vec3 ngpCross = cross(dFdx(ngpPosition), dFdy(ngpPosition));
    float ngpArea = dot(ngpCross, ngpCross);
    vec3 ngpNormal = ngpCross * inversesqrt(max(ngpArea, 1e-12));
    if (!gl_FrontFacing) ngpNormal = -ngpNormal;
    vec3 ngpSun = normalize(mat3(u_modelviewMat4f) * vec3(0.48, 0.82, 0.32));
    vec3 ngpUp = normalize(mat3(u_modelviewMat4f) * vec3(0.0, 1.0, 0.0));
    vec2 ngpUV = clamp(v_lightmap2f, vec2(0.03125), vec2(0.96875));
    vec3 ngpDark = EAGLER_TEXTURE_2D(u_samplerLightmap, vec2(0.03125)).rgb;
    vec3 ngpSkyColor = EAGLER_TEXTURE_2D(u_samplerLightmap, vec2(0.03125, ngpUV.y)).rgb;
    vec3 ngpBlockColor = EAGLER_TEXTURE_2D(u_samplerLightmap, vec2(ngpUV.x, 0.03125)).rgb;
    vec3 ngpLum = vec3(0.2126, 0.7152, 0.0722);
    float ngpSkyEnergy = max(dot(ngpSkyColor - ngpDark, ngpLum), 0.0);
    float ngpBlockEnergy = max(dot(ngpBlockColor - ngpDark, ngpLum), 0.0);
    float ngpSkyShare = ngpSkyEnergy / max(ngpSkyEnergy + ngpBlockEnergy, 0.10);
    float ngpDay = smoothstep(0.16, 0.83, dot(ngpSkyColor, ngpLum));
    float ngpDiffuse = max(dot(ngpNormal, ngpSun), 0.0);
    float ngpHemisphere = clamp(dot(ngpNormal, ngpUp) * 0.5 + 0.5, 0.0, 1.0);
    // Cool open-sky fill and warmer direct light. Preserve the engine's own time/weather and torch brightness.
    vec3 ngpAmbient = mix(vec3(0.48, 0.56, 0.72), vec3(0.66, 0.76, 0.94), ngpHemisphere);
    vec3 ngpDirect = vec3(1.06, 0.91, 0.67) * ngpDiffuse;
    vec3 ngpDayLight = ngpAmbient + ngpDirect;
    vec3 ngpNightLight = mix(vec3(0.78, 0.83, 0.96), vec3(1.02, 1.04, 1.12), ngpHemisphere);
    vec3 ngpLight = mix(ngpNightLight, ngpDayLight, ngpDay);
    float ngpWeight = clamp(ngpSkyShare, 0.0, 1.0) * step(1e-12, ngpArea);
    color.rgb *= sqrt(max(mix(vec3(1.0), ngpLight, ngpWeight), vec3(0.0)));
`;
    return s.replace(main,m=>"uniform highp mat4 u_modelviewMat4f;\n"+m).replace(fog,m=>light+"\n"+m);
  }
  proto.shaderSource=function(shader,s){
    patched.delete(shader);
    let replacement=null;
    try{
      if(typeof s==="string"&&this.getShaderParameter(shader,this.SHADER_TYPE)===this.FRAGMENT_SHADER&&this.canvas?.closest?.("#game_frame")){
        status.seen++;
        replacement=rewrite(s);
      }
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
    if(!status.fallbacks)status.reason="Native world lighting v2 compiled and linked";
  };
  return status;
}
window.NGP_INSTALL_WORLD_LIGHTING=installWorldLighting;
})();
