import { Navigate, Routes, Route } from "react-router";
import {
    UserLogin,
    UserSignUp,
    UserOtpVerify,
    UserSignupDetails,
} from "../components/user /UserAuth";
import {
    ForgotPasswordEmail,
    ForgotPasswordOtp,
    NewPassword,
    PasswordResetSuccess,
} from "../components/user /ForgotPassword";
import { OfficerLogin } from "../components/officer/OfficerAuth";
import { AdminLogin } from "../components/admin/AdminAuth";
import {
    ProtectedAdminRoutes,
    ProtectedUserRoutes,
    PublicAdminRoutes,
    UserGuestRoute,
} from "./ProtectedRoute";
import {
    OfficerGuestRoute,
    OfficerProtectedRoute,
} from "./OfficerProtectedRoute";
import { UserHome, UserProfile } from "../components/user /UserHome";
import { AdminHome, AdminProfile } from "../components/admin/AdminHome";
import CitizenManagement from "../components/admin/CitizenManagement";
import OfficerManagement from "../components/admin/OfficerManagement";
import {
    OfficerDashboard,
    OfficerHome,
    OfficerProfile,
} from "../components/officer/OfficerHome";

export function AppRouters(){ 
    return (
        <Routes>
            <Route element={<UserGuestRoute/>}>
                <Route path="/" element={<UserLogin/>}/>
            </Route>
            <Route path="/usersignup" element={<UserSignUp/>}/>
            <Route path="/usersignup/verify" element={<UserOtpVerify/>}/>
            <Route path="/usersignup/details" element={<UserSignupDetails/>}/>
            <Route path="/forgot-password" element={<ForgotPasswordEmail/>}/>
            <Route path="/forgot-password/verify" element={<ForgotPasswordOtp/>}/>
            <Route path="/forgot-password/new-password" element={<NewPassword/>}/>
            <Route path="/forgot-password/success" element={<PasswordResetSuccess/>}/>
            <Route element={<OfficerGuestRoute/>}>
                <Route path="/officer-login" element={<OfficerLogin/>}/>
            </Route>

            <Route element={<OfficerProtectedRoute/>}>
                <Route path="/officerhome" element={<OfficerHome/>}>
                    <Route index element={<OfficerDashboard/>}/>
                    <Route path="profile" element={<OfficerProfile/>}/>
                </Route>
                <Route
                    path="/officer-home"
                    element={<Navigate to="/officerhome" replace/>}
                />
                <Route
                    path="/officer-profile"
                    element={<Navigate to="/officerhome/profile" replace/>}
                />
            </Route>
            <Route element={<PublicAdminRoutes/>}>
                <Route path="/admin-login" element={<AdminLogin/>}/>
                <Route
                    path="/adminlogin"
                    element={<Navigate to="/admin-login" replace/>}
                />
            </Route>

            <Route element={<ProtectedAdminRoutes/>}>
                <Route path="/adminhome" element={<AdminHome/>}/>
                <Route path="/admin-home" element={<AdminHome/>}/>
                <Route path="/admin-profile" element={<AdminProfile/>}/>
                <Route path="/admin-citizens" element={<CitizenManagement/>}/>
                <Route path="/admin-officers" element={<OfficerManagement/>}/>
            </Route>

            <Route element={<ProtectedUserRoutes/>}>
                <Route path="/userhome" element={<UserHome/>}/>
                <Route path="/userprofile" element={<UserProfile/>}/>
            </Route>
           
        </Routes>
    )
}