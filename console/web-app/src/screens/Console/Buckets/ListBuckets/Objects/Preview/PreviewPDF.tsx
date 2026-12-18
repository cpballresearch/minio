// This file is part of MinIO Console Server
// Copyright (c) 2023 MinIO, Inc.
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU Affero General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU Affero General Public License for more details.
//
// You should have received a copy of the GNU Affero General Public License
// along with this program.  If not, see <http://www.gnu.org/licenses/>.

import React, { Fragment, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { Download } from "lucide-react";
import { Alert } from "../../../../../../components/ui/alert";
import { Button } from "../../../../../../components/ui/button";

pdfjs.GlobalWorkerOptions.workerSrc = "./scripts/pdf.worker.min.mjs";

interface IPreviewPDFProps {
  path: string;
  loading: boolean;
  onLoad: () => void;
  downloadFile: () => void;
}

const PreviewPDF = ({
  path,
  loading,
  onLoad,
  downloadFile,
}: IPreviewPDFProps) => {
  const [errorState, setErrorState] = useState<boolean>(false);
  const [totalPages, setTotalPages] = useState<number>(0);

  if (!path) {
    return null;
  }

  const renderPages = totalPages > 5 ? 5 : totalPages;
  const arrayCreate = Array.from(Array(renderPages).keys());

  const download = (
    <Button
      id="download-preview"
      variant="outline"
      icon={Download}
      onClick={downloadFile}
    >
      Download File
    </Button>
  );

  return (
    <Fragment>
      {errorState && totalPages === 0 && (
        <Alert variant="danger" title="Error" action={download}>
          File preview couldn't be displayed, Please try Download instead.
        </Alert>
      )}
      {!loading && !errorState && (
        <Alert variant="warning" title="File Preview" action={download}>
          This is a File Preview for the first {arrayCreate.length} pages of the
          document, if you wish to work with the full document please download
          instead.
        </Alert>
      )}
      {!errorState && (
        <div className="[&_canvas]:mx-auto [&_canvas]:!h-auto [&_canvas]:max-w-full">
          <Document
            file={path}
            onLoadSuccess={({ _pdfInfo }) => {
              setTotalPages(_pdfInfo.numPages || 0);
              setErrorState(false);
              onLoad();
            }}
            onLoadError={(error) => {
              setErrorState(true);
              onLoad();
              console.error(error);
            }}
          >
            {arrayCreate.map((item) => (
              <Page
                pageNumber={item + 1}
                key={`render-page-${item}`}
                renderAnnotationLayer={false}
                renderTextLayer={false}
                renderForms={false}
              />
            ))}
          </Document>
        </div>
      )}
    </Fragment>
  );
};

export default PreviewPDF;
