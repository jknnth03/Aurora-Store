import React from "react";
import { MODULES } from "./modules.jsx";
import PrivateRoutes from "./index.jsx";
import PublicRoute from "./PublicRoute.jsx";
import { lazyPage } from "../utils/lazyPage.js";

const Dashboard = lazyPage(() => import("../pages/dashboard/Dashboard.jsx"));
const Users = lazyPage(() => import("../pages/user-management/user/Users.jsx"));
const Roles = lazyPage(() => import("../pages/user-management/roles/Roles.jsx"));
const OneUser = lazyPage(() => import("../pages/user-management/one-user/OneUser.jsx"));
const Login = lazyPage(() => import("../pages/login/Login.jsx"));
const Stores = lazyPage(() => import("../pages/masterlist/stores/Stores.jsx"));
const ScoreRating = lazyPage(() => import("../pages/masterlist/score-rating/ScoreRating.jsx"));
const Checklist = lazyPage(() => import("../pages/masterlist/checklist/CheckList.jsx"));
const StoreChecklist = lazyPage(() => import("../pages/masterlist/store-checklist/StoreChecklist.jsx"));
const Region = lazyPage(() => import("../pages/masterlist/region/Region.jsx"));
const Area = lazyPage(() => import("../pages/masterlist/area/Area.jsx"));
const RegionHead = lazyPage(() => import("../pages/others/RegionHead.jsx"));
const AreaHead = lazyPage(() => import("../pages/others/AreadHead.jsx"));
const QADashboard = lazyPage(() => import("../pages/qa-dashboard/QADashboard.jsx"));
const StoreVisit = lazyPage(() => import("../pages/store-visit/StoreVisit.jsx"));
const QAChecklistMonitoring = lazyPage(() => import("../pages/qa-checklist-monitoring/QAChecklistMonitoring.jsx"));
const SurveyApproval = lazyPage(() => import("../pages/survey-approval/SurveyApproval.jsx"));
const CheckListSettings = lazyPage(() => import("../pages/settings/checklist-settings/CheckListSettings.jsx"));
const Guidelines = lazyPage(() => import("../pages/masterlist/guidelines/Guidelines.jsx"));

export const ROUTES = [
  {
    id: "LOGIN",
    path: MODULES.LOGIN.path,
    element: (
      <PublicRoute>
        <Login />
      </PublicRoute>
    ),
  },

  {
    element: <PrivateRoutes />,
    children: [
      {
        id: "DASHBOARD",
        path: MODULES.DASHBOARD.path,
        element: <Dashboard />,
        handle: { permission: MODULES.DASHBOARD.permissionId },
      },
      {
        id: "USERMANAGEMENT.USERS",
        path: `${MODULES.USERMANAGEMENT.path}/${MODULES.USERMANAGEMENT.children.USERS.path}`,
        element: <Users />,
        handle: {
          permission: MODULES.USERMANAGEMENT.children.USERS.permissionId,
        },
      },
      {
        id: "USERMANAGEMENT.ONEUSER",
        path: `${MODULES.USERMANAGEMENT.path}/${MODULES.USERMANAGEMENT.children.ONEUSER.path}`,
        element: <OneUser />,
        handle: {
          permission: MODULES.USERMANAGEMENT.children.ONEUSER.permissionId,
        },
      },
      {
        id: "USERMANAGEMENT.ROLES",
        path: `${MODULES.USERMANAGEMENT.path}/${MODULES.USERMANAGEMENT.children.ROLES.path}`,
        element: <Roles />,
        handle: {
          permission: MODULES.USERMANAGEMENT.children.ROLES.permissionId,
        },
      },
      {
        id: "MASTERLIST.STORES",
        path: `${MODULES.MASTERLIST.path}/${MODULES.MASTERLIST.children.STORES.path}`,
        element: <Stores />,
        handle: { permission: MODULES.MASTERLIST.children.STORES.permissionId },
      },
      {
        id: "MASTERLIST.SCORE_RATING",
        path: `${MODULES.MASTERLIST.path}/${MODULES.MASTERLIST.children.SCORE_RATING.path}`,
        element: <ScoreRating />,
        handle: {
          permission: MODULES.MASTERLIST.children.SCORE_RATING.permissionId,
        },
      },
      {
        id: "MASTERLIST.CHECKLIST",
        path: `${MODULES.MASTERLIST.path}/${MODULES.MASTERLIST.children.CHECKLIST.path}`,
        element: <Checklist />,
        handle: {
          permission: MODULES.MASTERLIST.children.CHECKLIST.permissionId,
        },
      },
      {
        id: "MASTERLIST.STORE_CHECKLIST",
        path: `${MODULES.MASTERLIST.path}/${MODULES.MASTERLIST.children.STORE_CHECKLIST.path}`,
        element: <StoreChecklist />,
        handle: {
          permission: MODULES.MASTERLIST.children.STORE_CHECKLIST.permissionId,
        },
      },
      {
        id: "MASTERLIST.REGION",
        path: `${MODULES.MASTERLIST.path}/${MODULES.MASTERLIST.children.REGION.path}`,
        element: <Region />,
        handle: { permission: MODULES.MASTERLIST.children.REGION.permissionId },
      },
      {
        id: "MASTERLIST.AREA",
        path: `${MODULES.MASTERLIST.path}/${MODULES.MASTERLIST.children.AREA.path}`,
        element: <Area />,
        handle: { permission: MODULES.MASTERLIST.children.AREA.permissionId },
      },
      {
        id: "OTHERS.REGION_HEAD",
        path: `${MODULES.OTHERS.path}/${MODULES.OTHERS.children.REGION_HEAD.path}`,
        element: <RegionHead />,
        handle: {
          permission: MODULES.OTHERS.children.REGION_HEAD.permissionId,
        },
      },
      {
        id: "OTHERS.AREA_HEAD",
        path: `${MODULES.OTHERS.path}/${MODULES.OTHERS.children.AREA_HEAD.path}`,
        element: <AreaHead />,
        handle: {
          permission: MODULES.OTHERS.children.AREA_HEAD.permissionId,
        },
      },
      {
        id: "QA.QA_CHECKLIST",
        path: MODULES.QA.path,
        element: <QADashboard />,
        handle: { permission: MODULES.QA.permissionId },
      },
      {
        id: "QA.STORE_VISIT",
        path: MODULES.STORE_VISIT.path,
        element: <StoreVisit />,
        handle: { permission: MODULES.STORE_VISIT.permissionId },
      },
      {
        id: "QA.QA_MONITORING",
        path: MODULES.QA_MONITORING.path,
        element: <QAChecklistMonitoring />,
        handle: { permission: MODULES.QA_MONITORING.permissionId },
      },
      {
        id: "SURVEY_APPROVAL.APPROVER_DASHBOARD",
        path: MODULES.SURVEY_APPROVAL.path,
        element: <SurveyApproval />,
        handle: { permission: MODULES.SURVEY_APPROVAL.permissionId },
      },
      {
        id: "SETTINGS.CHECKLIST_SETTINGS",
        path: `${MODULES.SETTINGS.path}/${MODULES.SETTINGS.children.CHECKLIST_SETTINGS.path}`,
        element: <CheckListSettings />,
        handle: {
          permission: MODULES.SETTINGS.children.CHECKLIST_SETTINGS.permissionId,
        },
      },
      {
        id: "SETTINGS.GUIDELINES",
        path: `${MODULES.SETTINGS.path}/${MODULES.SETTINGS.children.GUIDELINES.path}`,
        element: <Guidelines />,
        handle: {
          permission: MODULES.SETTINGS.children.GUIDELINES.permissionId,
        },
      },
    ],
  },
];
