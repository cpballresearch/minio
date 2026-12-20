// This file is part of MinIO Console Server
// Copyright (c) 2021 MinIO, Inc.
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

import React from "react";
import { Link } from "react-router-dom";
import Brand from "../common/Brand";
import Copyright from "../common/Copyright";
import { buttonVariants } from "../components/ui/button";

const NotFound: React.FC = () => (
  <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-background p-page text-center">
    <Brand variant="mark" className="h-16" />
    <p className="text-foreground-muted">404 Error</p>
    <h1 className="text-xl font-semibold">
      Sorry, the page could not be found.
    </h1>
    <Link to="/browser" className={buttonVariants()}>
      Go to the Object Browser
    </Link>
    <Copyright />
  </div>
);

export default NotFound;
