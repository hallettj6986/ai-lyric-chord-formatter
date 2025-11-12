import React, { useEffect } from 'react';

interface PrintStylesProps {
  orientation: 'portrait' | 'landscape';
}

const PrintStyles: React.FC<PrintStylesProps> = ({ orientation }) => {
  useEffect(() => {
    const styleId = 'print-orientation-style';
    let styleElement = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleElement) {
      styleElement = document.createElement('style');
      styleElement.id = styleId;
      document.head.appendChild(styleElement);
    }
    
    styleElement.innerHTML = `
      @media print {
        @page {
          size: ${orientation};
          margin: 0.5in;
        }
      }
    `;
  }, [orientation]);

  return null;
};

export default PrintStyles;
