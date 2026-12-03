import * as T from './vendor/three/build/three.module.js';
import {OrbitControls} from './vendor/three/examples/jsm/controls/OrbitControls.js';
import {GLTFLoader} from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
import {RoomEnvironment} from './vendor/three/examples/jsm/environments/RoomEnvironment.js';
export async function mountTank(root, project) {
 root.classList.add('tank-viewer');root.innerHTML='<div class="tank-stage"></div><div class="tank-stats"></div><div class="tank-bottom" role="group" aria-label="显示模式"></div><div class="tank-side" role="group" aria-label="视图控制"></div><p class="tank-hint">正在加载模型与四组贴图…</p>';
 const stage=root.querySelector('.tank-stage'),hint=root.querySelector('.tank-hint');let disposed=false,raf,observer,model;const materials=new Set(),textures=new Set();
 let renderer;try { renderer=new T.WebGLRenderer({antialias:true,alpha:true}); } catch { hint.textContent='当前浏览器未启用 WebGL，请使用支持硬件加速的浏览器查看 3D 模型。'; return () => root.replaceChildren(); }renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x000000,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;stage.append(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.01,10000),controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room);scene.environment=env.texture;room.dispose();pmrem.dispose();
 const light=new T.DirectionalLight(0xffffff,2.5);light.position.set(4,8,5);scene.add(light,new T.HemisphereLight(0xffffff,0x303540,1.3));
 function button(parent,label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.title=label;b.onclick=fn;parent.append(b);return b;}
 const bottom=root.querySelector('.tank-bottom'),side=root.querySelector('.tank-side');const modes=[];
 function mode(key){if(!model)return;model.traverse(o=>{if(o.isMesh)o.material=o.userData.modes[key];});modes.forEach(([k,b])=>b.setAttribute('aria-pressed',String(k===key)));}
 for(const [key,label] of [['pbr','材质'],['clay','白模'],['wire','线框'],['normal','法线']]){const b=button(bottom,label,()=>mode(key));b.setAttribute('aria-pressed',String(key==='pbr'));modes.push([key,b]);}
 let bright=false;button(side,'灯光',()=>{bright=!bright;renderer.toneMappingExposure=bright?1.8:1.25;});const spin=button(side,'旋转',()=>{controls.autoRotate=!controls.autoRotate;spin.setAttribute('aria-pressed',String(controls.autoRotate));});let home=new T.Vector3();button(side,'复位',()=>{camera.position.copy(home);controls.target.set(0,0,0);controls.update();});button(side,'全屏',async()=>{try{if(document.fullscreenElement===root)await document.exitFullscreen();else await root.requestFullscreen();}catch{hint.textContent='当前浏览器不支持全屏，可使用双指缩放。';}});
 const resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};observer=new ResizeObserver(resize);observer.observe(stage);resize();
 const animate=()=>{if(disposed)return;raf=requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);};animate();
 try {
 const [gltf,stats]=await Promise.all([new GLTFLoader().loadAsync(project.model),fetch('assets/tank/stats.json').then(r=>r.json())]);model=gltf.scene;
 model.traverse(o=>{if(!o.isMesh)return;const original=o.material;materials.add(original);for(const val of Object.values(original))if(val?.isTexture){textures.add(val);val.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());}o.userData.modes={pbr:original,clay:new T.MeshStandardMaterial({color:0xc3c6c9,roughness:.65}),wire:new T.MeshBasicMaterial({color:0x9ddddd,wireframe:true}),normal:new T.MeshNormalMaterial()};Object.values(o.userData.modes).forEach(m=>materials.add(m));});
 if(disposed){model.traverse(o=>o.geometry?.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());return;}
 const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());model.position.sub(center);const longest=Math.max(size.x,size.y,size.z);const scale=5/longest;model.scale.setScalar(scale);model.position.multiplyScalar(scale);scene.add(model);home.set(7,4.5,8);camera.position.copy(home);controls.minDistance=1;controls.maxDistance=25;controls.update();
 root.querySelector('.tank-stats').textContent=`三角面 ${stats.triangles.toLocaleString()} · 顶点 ${stats.vertices.toLocaleString()}`;hint.textContent='拖动旋转 · 滚轮缩放 · 右键平移';
 }catch(e){hint.textContent='模型加载失败，请刷新重试。';}
 return ()=>{disposed=true;cancelAnimationFrame(raf);observer.disconnect();controls.dispose();model?.traverse(o=>o.geometry?.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());env.dispose();renderer.dispose();root.replaceChildren();};
}
