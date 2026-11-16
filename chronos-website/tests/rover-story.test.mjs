import test from 'node:test';
import assert from 'node:assert/strict';
import {storyState,captionOpacity,STORY_KEYS} from '../rover-story-math.js';

test('the story opens complete, fully explodes, and returns to the original assembly',()=>{
  assert.equal(storyState(0).assembly,1);assert.equal(storyState(.05).assembly,1);
  assert.equal(storyState(.16).assembly,0);assert.equal(storyState(.86).assembly,1);assert.equal(storyState(1).assembly,1);
  assert(storyState(.53).assembly>.4&&storyState(.53).assembly<.7);
  assert(storyState(.69).assembly>.65&&storyState(.69).assembly<1);
});
test('poses and camera states are deterministic when revisiting scroll positions',()=>{
  const progress=[0,.08,.19,.27,.31,.43,.56,.69,.8,.93,1];
  const forward=progress.map(storyState),backward=[...progress].reverse().map(storyState).reverse();assert.deepEqual(forward,backward);
  for(let i=0;i<progress.length;i++){storyState(.99);storyState(.01);assert.deepEqual(storyState(progress[i]),forward[i]);}
});
test('every camera and assembly channel remains continuous at all narrative keys',()=>{
  for(const {at} of STORY_KEYS){
    const before=storyState(at-1e-6),after=storyState(at+1e-6);
    for(const key of ['assembly','yaw','elevation','framing','x','mechanics','blueprint','electronics','fov','materialReveal'])assert(Math.abs(before[key]-after[key])<.001,`${key} jumps at ${at}`);
  }
  for(let p=0;p<=1;p+=.002){const state=storyState(p);for(const [key,value] of Object.entries(state))assert(Number.isFinite(value),`${key} is not finite`);assert(state.assembly>=0&&state.assembly<=1);}
});
test('chapter captions are readable in the middle and inactive outside their segment',()=>{
  for(const [i,p] of [0,.28,.53,.76,.95].entries()){
    assert.equal(storyState(p).chapter,i);assert.equal(captionOpacity(p,i),1);
    for(let j=0;j<5;j++)if(j!==i)assert.equal(captionOpacity(p,j),0);
  }
  assert.equal(captionOpacity(0,0),1);assert.equal(captionOpacity(1,4),1);
});
