import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { TemplateDefinition } from '../../data/templates.ts';
import { pagesFromTemplate } from '../../services/projectSeed.ts';
import { StyledElement } from '../editor/StyledElement.tsx';
import { TYPE_TO_VARIANT, type StyleKey } from '../../data/styles.ts';

interface Props {
  template: TemplateDefinition;
  page?: number;
  className?: string;
}

/**
 * Renders the exact canvas the template opens with, scaled to fit.
 * The gallery, the preview modal and the editor therefore cannot disagree.
 */
export const TemplateCanvasPreview: React.FC<Props> = ({ template, page = 0, className = '' }) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  const pages = useMemo(() => pagesFromTemplate(template), [template]);
  const current = pages[Math.min(page, pages.length - 1)] || pages[0];
  const boardWidth = current?.width || 1200;
  const boardHeight = current?.height || 800;

  useEffect(() => {
    const host = hostRef.current;
    if (!host || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) setSize({ width: rect.width, height: rect.height });
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  const scale = size.width && size.height
    ? Math.min(size.width / boardWidth, size.height / boardHeight)
    : 0;
  const left = Math.max(0, (size.width - boardWidth * scale) / 2);
  const top = Math.max(0, (size.height - boardHeight * scale) / 2);
  const portrait = boardHeight > boardWidth * 1.1;

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={`relative h-full w-full overflow-hidden ${className}`}
      style={{ background: portrait ? '#E7E5EC' : current?.background || '#FFFFFF' }}
    >
      {scale > 0 && current && (
        <div
          className="absolute origin-top-left overflow-hidden"
          style={{
            left,
            top,
            width: boardWidth,
            height: boardHeight,
            transform: `scale(${scale})`,
            background: current.background || '#FFFFFF',
            borderRadius: portrait ? 18 / scale : 0,
            boxShadow: portrait ? `0 ${14 / scale}px ${40 / scale}px rgba(15,18,30,.22)` : undefined,
          }}
        >
          {current.items.map((item) => (
            <div
              key={item.id}
              style={{
                position: 'absolute',
                left: item.x,
                top: item.y,
                width: item.w,
                height: item.h,
              }}
            >
              <StyledElement
                style={(item.variant || TYPE_TO_VARIANT[item.type] || 'card-elevated') as StyleKey}
                label={item.label}
                texts={item.texts}
                color={item.color}
                src={item.src}
                fontSize={item.fontSize}
                fontWeight={item.fontWeight}
                align={item.align}
                fill={item.fill}
                strokeColor={item.strokeColor}
                strokeWidth={item.strokeWidth}
                radius={item.radius}
                fontFamily={item.fontFamily}
                italic={item.italic}
                underline={item.underline}
                tracking={item.tracking}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
