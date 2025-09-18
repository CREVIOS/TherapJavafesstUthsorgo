'use client';

import {
  SpecialZoomLevel,
  ViewMode,
  Viewer,
  Worker,
} from '@react-pdf-viewer/core';
import React from 'react';

import { defaultLayoutPlugin } from '@react-pdf-viewer/default-layout';

import '@react-pdf-viewer/core/lib/styles/index.css';
import '@react-pdf-viewer/default-layout/lib/styles/index.css';

const PDFViewer = ({
  publicURL,
  pageNumber = 1,
}: {
  publicURL: string;
  pageNumber?: number;
}) => {
  const defaultLayoutPluginInstance = defaultLayoutPlugin();

  return (
    <Worker workerUrl='https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js'>
      <div style={{ height: '100%', width: '100%' }}>
        <Viewer
          theme={{ theme: 'auto' }}
          defaultScale={SpecialZoomLevel.PageWidth}
          viewMode={ViewMode.SinglePage}
          initialPage={pageNumber - 1}
          plugins={[defaultLayoutPluginInstance]}
          fileUrl={publicURL}
        />
      </div>
    </Worker>
  );
};

export default PDFViewer;