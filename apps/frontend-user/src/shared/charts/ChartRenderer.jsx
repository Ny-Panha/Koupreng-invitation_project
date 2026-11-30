import { useEffect,useRef } from 'react';
import { useAppearanceStore } from '@/stores/useAppearanceStore';
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';
import * as echarts from 'echarts/core';
import { BarChart,LineChart,PieChart } from 'echarts/charts';
import { GridComponent,TooltipComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';
import { chartValue } from './chartFormat';

echarts.use([BarChart,LineChart,PieChart,GridComponent,TooltipComponent,SVGRenderer]);

export default function ChartRenderer({rows,kind,currency,lang,onSelect,selectedKey}) {
  const host=useRef(null),instance=useRef(null),mode=useAppearanceStore(state => state.mode),reduced=usePrefersReducedMotion();
  const previousKind=useRef(null);
  useEffect(() => {
    const element=host.current;
    const chart=echarts.init(element,null,{renderer:'svg'});instance.current=chart;
    let frame=0,lastWidth=0,lastHeight=0;
    const resize=() => {cancelAnimationFrame(frame);frame=requestAnimationFrame(() => {const {width,height}=element.getBoundingClientRect();if(width>0 && height>0 && (width !== lastWidth || height !== lastHeight)){lastWidth=width;lastHeight=height;chart.resize();}});};
    const observer=new ResizeObserver(resize);observer.observe(element);
    const print=() => {chart.setOption({animation:false});chart.resize();};
    const afterPrint=() => {chart.setOption({animation:!window.matchMedia('(prefers-reduced-motion: reduce)').matches});resize();};
    window.addEventListener('beforeprint',print);window.addEventListener('afterprint',afterPrint);
    return () => {observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener('beforeprint',print);window.removeEventListener('afterprint',afterPrint);chart.dispose();instance.current=null;};
  },[]);
  useEffect(() => {
    const element=host.current;
    if (!element) return;
    const style=getComputedStyle(element);
    const token=(name,fallback) => style.getPropertyValue(name).trim() || fallback;
    const ink=token('--ui-theme-ink','#1e2824'),muted=token('--ui-theme-muted','#525f58'),line=token('--ui-theme-border','#e4dccd');
    const palette=[token('--ui-theme-action','#1c3a32'),token('--ui-theme-gold','#956b30'),token('--ui-theme-info','#39788a'),token('--ui-theme-muted','#66736b')];
    const color=row => row.tone === 'danger' ? token('--ui-theme-danger','#b91c1c') : row.tone === 'success' ? token('--ui-theme-success','#1b6b32') : row.tone === 'warning' ? token('--ui-theme-warning','#a15c08') : row.tone === 'gold' ? palette[1] : row.tone === 'info' ? palette[2] : row.tone === 'muted' ? palette[3] : palette[0];
    const format=value => chartValue(value,currency,lang);
    const dayFormat=value => new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'km-KH',{month:'short',day:'numeric',timeZone:'Asia/Phnom_Penh'}).format(value);
    const compact=value => new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'km-KH',{notation:'compact',maximumFractionDigits:1}).format(value);
    const chart=instance.current;
    if(!chart) return;
    const base={animation:!reduced,animationDuration:220,animationDurationUpdate:180,textStyle:{fontFamily:style.fontFamily,fontSize:12,color:ink},
      tooltip:{trigger:'item',renderMode:'richText',confine:true,backgroundColor:token('--ui-theme-raised','#fff'),borderColor:line,textStyle:{color:ink,fontFamily:style.fontFamily},formatter:item => `${Array.isArray(item.value) ? dayFormat(item.value[0]) : item.name}\n${format(Array.isArray(item.value) ? item.value[1] : item.value)}${currency ? ` ${currency}` : ''}`},
      color:palette};
    const data=rows.map((row,index) => ({name:row.label,value:row.value,itemStyle:{color:row.tone ? color(row) : kind === 'donut' ? palette[index%palette.length] : color(row),opacity:selectedKey && row.key !== selectedKey ? .45 : 1}}));
    let option;
    if(kind === 'donut') option={...base,series:[{type:'pie',radius:['57%','80%'],center:['50%','50%'],startAngle:90,padAngle:3,minAngle:0,avoidLabelOverlap:true,label:{show:false},emphasis:{scaleSize:4},itemStyle:{borderRadius:5},data}]};
    else if(kind === 'line') option={...base,grid:{left:8,right:20,top:20,bottom:20,containLabel:true},xAxis:{type:'time',minInterval:86400000,axisLine:{lineStyle:{color:line}},axisTick:{show:false},splitLine:{show:false},axisLabel:{color:muted,hideOverlap:true,formatter:dayFormat}},yAxis:{type:'value',minInterval:currency ? undefined : 1,axisLabel:{color:muted,formatter:compact},splitLine:{lineStyle:{color:line,type:'dashed'}}},series:[{type:'line',smooth:false,showSymbol:true,symbolSize:7,connectNulls:false,lineStyle:{width:2.5},itemStyle:{color:palette[0]},data:rows.map(row => [new Date(`${row.date || row.key}T12:00:00+07:00`).getTime(),row.value]),areaStyle:{opacity:.07}}]};
    else option={...base,grid:{left:8,right:88,top:12,bottom:28,containLabel:true},xAxis:{type:'value',axisLabel:{color:muted,fontSize:11,formatter:compact},minInterval:currency ? undefined : 1,splitLine:{lineStyle:{color:line,type:'dashed'}}},yAxis:{type:'category',inverse:true,data:rows.map(row => row.label),axisLine:{show:false},axisTick:{show:false},axisLabel:{color:ink,width:110,overflow:'truncate',lineHeight:23,fontSize:12}},series:[{type:'bar',data,barMaxWidth:22,label:{show:true,position:'right',color:ink,fontSize:11,formatter:item => format(item.value)},itemStyle:{borderRadius:[0,5,5,0]},emphasis:{itemStyle:{opacity:1}}}]};
    chart.setOption(option,{notMerge:previousKind.current !== kind});
    previousKind.current=kind;
    chart.off('click');
    if(onSelect) chart.on('click',event => {const row=rows[event.dataIndex];if(row && row.selectable !== false) onSelect(row.key);});
  },[rows,kind,currency,lang,mode,reduced,onSelect,selectedKey]);
  return <div className={`kp-chart-canvas is-${kind}`} style={kind === 'bar' ? {height:Math.max(140,Math.min(280,rows.length*42+56))} : undefined} ref={host} aria-hidden="true" />;
}
