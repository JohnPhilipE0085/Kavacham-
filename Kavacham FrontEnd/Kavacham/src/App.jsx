
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { AppRouters } from './routes/AppRoute';
import { checkAdminSession } from "./features/admin/adminAuthSlice";

function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(checkAdminSession());
  }, [dispatch]);

  return (
      <AppRouters/>
  )
}

export default App
