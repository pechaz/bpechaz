(function(root){
'use strict';
// Supporting colors and treatments are reviewable art experiments, never geometry/camera settings.
const themes=[
{id:'indigo-1',name:'Indigo',subtitle:'',material:'',light:'#b89cff',wall:'#220d79',floor:'#090d21',motif:'rays',accent:'#ffc36d'},
{id:'pearl',name:'Pearl',subtitle:'',material:'',light:'#f4d9ee',wall:'#211374',floor:'#0b1223',motif:'diamonds',accent:'#f4d9ee'},
{id:'rose',name:'Aurora',subtitle:'',material:'',light:'#7e4ef5',wall:'#2a1282',floor:'#090b24',motif:'petals',accent:'#af83ff'},
{id:'moonlight',name:'Moonlight',subtitle:'',material:'',light:'#8c8cff',wall:'#141c57',floor:'#170d2a',motif:'orbits',accent:'#a6a7ff'},
{id:'split-light',name:'Twilight',subtitle:'',material:'',light:'#7a4fef',wall:'#271171',floor:'#090d21',motif:'arches',accent:'#f2a34c'},
{id:'finale-6',name:'Finale',subtitle:'',material:'',light:'#b89cff',wall:'#1f1274',floor:'#090d21',motif:'sparks',accent:'#ffc72c'}].map((t,i)=>Object.freeze({...t,dayId:i+1,approval:'art-review'}));
root.MazeThemes=Object.freeze(themes);
if(typeof module!=='undefined')module.exports=themes;
})(globalThis);
