"use client";

import { useEffect, useRef } from "react";

type Point = [number, number];

// Draw the two speech bubbles on the same oblique grid as the backdrop.
export function DiscussionArt() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const draw = () => {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const scale = Math.min(width / 450, height / 280) * dpr;
      ctx.setTransform(scale, 0, 0, scale, (canvas.width - 450 * scale) / 2, (canvas.height - 280 * scale) / 2);
      function polygon(points: Point[], fill: string, stroke?: string) {
        ctx!.beginPath();
        points.forEach(([x, y], i) => i ? ctx!.lineTo(x, y) : ctx!.moveTo(x, y));
        ctx!.closePath();
        ctx!.fillStyle = fill;
        ctx!.fill();
        if (stroke) { ctx!.strokeStyle = stroke; ctx!.lineWidth = 1; ctx!.stroke(); }
      }
      function bubble(x: number, y: number, unit: number, rise: number, warm: boolean) {
        const outline: Point[] = [[1,0],[13,0],[13,1],[14,1],[14,8],[13,8],[13,9],[6,9],[3,12],[3,9],[1,9],[1,8],[0,8],[0,1],[1,1]];
        const front = (a: number, b: number): Point => [x + a * unit, y + b * unit - a * rise];
        const face = outline.map(([a,b]) => front(a,b));
        const dx = -unit * 2.6, dy = -unit * 1.3;
        const back: Point[] = face.map(([a,b]) => [a + dx,b + dy]);
        for (let i = 0; i < face.length; i++) {
          const j = (i + 1) % face.length;
          const horizontal = outline[i][1] === outline[j][1];
          polygon([back[i],back[j],face[j],face[i]], warm ? (horizontal ? "#ffab77" : "#ba4d29") : (horizontal ? "#deebba" : "#8fa97c"), "#303b31");
        }
        polygon(face, warm ? "#ff7648" : "#c8dfaa", "#303b31");
        ctx!.save();
        ctx!.clip();
        ctx!.fillStyle = warm ? "rgba(115,47,16,.17)" : "rgba(62,94,55,.18)";
        for (let a=0; a<14; a+=0.28) for (let b=0; b<12; b+=0.28) {
          const [px,py]=front(a,b);
          ctx!.fillRect(px,py,.95,.95);
        }
        if (warm) {
          for (const a of [3,6.1,9.2]) polygon([front(a,3.6),front(a+1.65,3.6),front(a+1.65,5.25),front(a,5.25)],"#33392d");
        } else {
          const code: Point[][] = [[[4.4,2.2],[2.1,4.4],[4.4,6.6],[5.2,5.8],[3.7,4.4],[5.2,3]],[[7.7,2],[6,6.6],[7,6.6],[8.7,2]],[[9.8,2.2],[9,3],[10.5,4.4],[9,5.8],[9.8,6.6],[12,4.4]]];
          code.forEach(shape => polygon(shape.map(([a,b])=>front(a,b)), "#334137"));
        }
        ctx!.restore();
      }
      bubble(89,94,13.7,3.9,true);
      bubble(231,159,11,3.1,false);
      ctx.strokeStyle="#8e9b85";
      ctx.lineWidth=1;
      for (const [x,y] of [[74,41],[351,42],[404,189],[151,248],[41,188]]) {
        ctx.beginPath(); ctx.moveTo(x-4,y); ctx.lineTo(x+4,y); ctx.moveTo(x,y-4); ctx.lineTo(x,y+4); ctx.stroke();
      }
    };
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    draw();
    return () => observer.disconnect();
  }, []);
  return <canvas className="discussion-art" ref={ref} aria-hidden="true" />;
}
