import { BrowserRouter, Route, Routes } from "react-router";
import { RequireLogin } from "../features/auth/components/RequireLogin";
import { Layout } from "./Layout";

/** כל הנתיבים של האתר. כל פיצ'ר מוסיף כאן את העמודים שלו. */
export function App() {
  return (
    <RequireLogin>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<p>ברוך הבא. כאן יופיעו המשרות.</p>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </RequireLogin>
  );
}
