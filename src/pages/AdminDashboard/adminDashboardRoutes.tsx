import { ReactNode } from "react";
import {
  Home,
  Users,
  BookOpen,
  DollarSign,
  PlayCircle,
  Settings,
  CreditCard,
  GraduationCap,
  Play,
  UserCheck,
  FileQuestion,
  Clock,
  Book,
  Calendar,
  FileText,
  ClipboardList,
  AlertCircle,
  Layers,
  Package,
  Coins,
  ShieldCheck,
  Repeat,
  Trophy,
  MessageSquare,
  FolderOpen,
  ShoppingCart,
  LifeBuoy,
  Award,
  Scale,
  CalendarClock,
  HelpCircle,
  Link2,
} from 'lucide-react';
import TransactionRequests from "../../features/admin/pages/TransactionRequests";

export interface RouteConfig {
  id: string;
  label: string;
  icon?: any;
  path: string; // The relative path for routing
  fullPath?: string; // Optional for Sidebar grouping cases
  element?: ReactNode;
  subItems?: RouteConfig[];
}

import { lazyWithRetry } from "../../utils/lazyWithRetry";

// --- Lazy Loading Admin Page Components from Features ---
const UsersPage = lazyWithRetry(() => import("../../features/admin/pages/Users"));
const ModeratorPage = lazyWithRetry(() => import("../../features/admin/pages/Moderator"));
const StudentsPage = lazyWithRetry(() => import("../../features/admin/pages/Students"));
const TeachersPage = lazyWithRetry(() => import("../../features/admin/pages/Teachers"));
const ParentsPage = lazyWithRetry(() => import("../../features/admin/pages/Parents"));
const ParentLinksPage = lazyWithRetry(() => import("../../features/admin/pages/ParentLinks"));
const SessionsPage = lazyWithRetry(() => import("../../features/admin/pages/Sessions"));
const AgendaPage = lazyWithRetry(() => import("../../features/admin/pages/Agenda"));
const ExamsPage = lazyWithRetry(() => import("../../features/admin/pages/Exams"));
const AssignmentsPage = lazyWithRetry(() => import("../../features/admin/pages/Assignments"));
const SubscriptionRequestsPage = lazyWithRetry(
  () => import("../../features/admin/pages/SubscriptionRequests"),
);
const AllSubscriptionsPage = lazyWithRetry(() => import("../../features/admin/pages/AllSubscriptions"));
const PlansPage = lazyWithRetry(() => import("../../features/admin/pages/Plans"));
const CurrenciesPage = lazyWithRetry(() => import("../../features/admin/pages/Currencies"));
const ExpensesPage = lazyWithRetry(() => import("../../features/admin/pages/Expenses"));
const TransactionsPage = lazyWithRetry(() => import("../../features/admin/pages/Transactions"));
const TeacherRequestsPage = lazyWithRetry(() => import("../../features/admin/pages/TeacherRequests"));
const TeacherProfileRequestsPage = lazyWithRetry(() => import("../../features/admin/pages/TeacherProfileRequests"));
const TeacherSubscriptionsPage = lazyWithRetry(
  () => import("../../features/admin/pages/TeacherSubscriptions"),
);
const TeacherAvailabilityPage = lazyWithRetry(
  () => import("../../features/admin/pages/TeacherAvailability"),
);
const FeedbackPage = lazyWithRetry(() => import("../../features/admin/pages/Feedback"));

const SubjectsPage = lazyWithRetry(() => import("../../features/admin/pages/Subjects"));
const CategoriesPage = lazyWithRetry(() => import("../../features/admin/pages/Categories"));
const CourseOrdersPage = lazyWithRetry(() => import("../../features/admin/pages/CourseOrders"));
const SupportTicketsPage = lazyWithRetry(() => import("../../features/admin/pages/SupportTickets"));
const LMSCoursesPage = lazyWithRetry(() => import("../../features/admin/pages/LMSCourses/LMSCourses"));
const SettingsPage = lazyWithRetry(() => import("../../features/admin/pages/Settings"));
const RolesPage = lazyWithRetry(() => import("../../features/admin/pages/Roles"));
const NotificationsPage = lazyWithRetry(() => import("../../features/admin/pages/Notifications"));
const ViolationsPage = lazyWithRetry(() => import("../../features/admin/pages/Violations"));
const RanksPage = lazyWithRetry(() => import("../../features/admin/pages/Ranks"));

const ModeratorsPage = lazyWithRetry(() => import("../../features/admin/pages/ModeratorsRequests"));
const CertificatesPage = lazyWithRetry(() => import("../../features/admin/pages/Certificates"));
const LedgerPage = lazyWithRetry(() => import("../../features/admin/pages/Ledger"));
const SessionRequestsPage = lazyWithRetry(() => import("../../features/admin/pages/SessionRequests"));
const QuestionBankPage = lazyWithRetry(() => import("../../features/admin/pages/QuestionBank"));
const ChatMonitorPage = lazyWithRetry(() => import("../../features/admin/pages/ChatMonitor"));

export const adminDashboardRoutes: RouteConfig[] = [
  {
    id: "dashboard",
    label: "sidebar_dashboard",
    icon: Home,
    path: "",
  },

  {
    id: "lms",
    label: "sidebar_lms",
    icon: PlayCircle,
    path: "lms",
    subItems: [
      {
        id: "lms-courses",
        label: "sidebar_courses",
        icon: Play,
        path: "lms-courses",
        element: <LMSCoursesPage />,
      },
      {
        id: "categories",
        label: "sidebar_categories",
        icon: FolderOpen,
        path: "categories",
        element: <CategoriesPage />,
      },
      {
        id: "course-orders",
        label: "sidebar_course_orders",
        icon: ShoppingCart,
        path: "course-orders",
        element: <CourseOrdersPage />,
      },
    ],
  },
  {
    id: "users",
    label: "sidebar_user_management",
    icon: Users,
    path: "users",
    subItems: [
      {
        id: "admins",
        label: "sidebar_admins",
        icon: UserCheck,
        path: "admins",
        element: <UsersPage />,
      },
      {
        id: "moderators",
        label: "sidebar_moderators",
        icon: UserCheck,
        path: "moderators",
        element: <ModeratorPage />,
      },
      {
        id: "students",
        label: "sidebar_students",
        icon: GraduationCap,
        path: "students",
        element: <StudentsPage />,
      },
      {
        id: "ranks",
        label: "sidebar_ranks",
        icon: Trophy,
        path: "ranks",
        element: <RanksPage />,
      },
      {
        id: "parents",
        label: "sidebar_parents",
        icon: Users,
        path: "parents",
        element: <ParentsPage />,
      },
      {
        id: "parent-links",
        label: "sidebar_parent_links",
        icon: Link2,
        path: "parent-links",
        element: <ParentLinksPage />,
      },
    ],
  },

  {
    id: "teachers-section",
    label: "sidebar_teachers",
    icon: GraduationCap,
    path: "teachers-group",
    subItems: [
      {
        id: "teachers",
        label: "sidebar_teachers",
        icon: GraduationCap,
        path: "teachers",
        element: <TeachersPage />,
      },
      {
        id: "teacher-profile-requests",
        label: "sidebar_teacher_profile_requests",
        icon: UserCheck,
        path: "teacher-profile-requests",
        element: <TeacherProfileRequestsPage />,
      },
      {
        id: "teacher-availability",
        label: "sidebar_available",
        icon: Clock,
        path: "teacher-availability",
        element: <TeacherAvailabilityPage />,
      },
      {
        id: "subjects",
        label: "sidebar_subjects",
        icon: Book,
        path: "subjects",
        element: <SubjectsPage />,
      },
    ],
  },
  {
    id: "content",
    label: "sidebar_academic_content",
    icon: BookOpen,
    path: "content",
    subItems: [
      {
        id: "sessions",
        label: "sidebar_sessions",
        icon: Play,
        path: "sessions",
        element: <SessionsPage />,
      },
      {
        id: "agenda",
        label: "sidebar_agenda",
        icon: Calendar,
        path: "agenda",
        element: <AgendaPage />,
      },
      {
        id: "feedback",
        label: "sidebar_feedback",
        icon: MessageSquare,
        path: "feedback",
        element: <FeedbackPage />,
      },
      {
        id: "exams",
        label: "sidebar_exams",
        icon: FileText,
        path: "exams",
        element: <ExamsPage />,
      },
      // {
      //   id: "daily-quran",
      //   label: "sidebar_daily_quran",
      //   icon: BookOpen,
      //   path: "daily-quran",
      //   element: <DailyQuranPage />,
      // },
      {
        id: "assignments",
        label: "sidebar_assignments",
        icon: ClipboardList,
        path: "assignments",
        element: <AssignmentsPage />,
      },
      {
        id: "question-bank",
        label: "sidebar_question_bank",
        icon: HelpCircle,
        path: "question-bank",
        element: <QuestionBankPage />,
      },
      {
        id: "certificates",
        label: "sidebar_certificates",
        icon: Award,
        path: "certificates",
        element: <CertificatesPage />,
      },
    ],
  },
  {
    id: "subscriptions",
    label: "sidebar_subscription_requests",
    icon: CreditCard,
    path: "subscriptions-group",
    subItems: [
      {
        id: "subscription-requests",
        label: "sidebar_subscription_requests",
        icon: AlertCircle,
        path: "subscription-requests",
        element: <SubscriptionRequestsPage />,
      },
      {
        id: "teacher-subscriptions",
        label: "sidebar_teacher_subscriptions",
        icon: UserCheck,
        path: "teacher-subscriptions",
        element: <TeacherSubscriptionsPage />,
      },
      {
        id:"moderators-subscriptions",
        label:"sidebar_moderators_subscriptions",
        icon:UserCheck,
        path:"moderators-subscriptions",
        element:<ModeratorsPage />
      },
      {
        id: "all-subscriptions",
        label: "sidebar_all_subscriptions",
        icon: Layers,
        path: "all-subscriptions",
        element: <AllSubscriptionsPage />,
      },
      {
        id: "plans",
        label: "sidebar_plans",
        icon: Package,
        path: "plans",
        element: <PlansPage />,
      },
    ],
  },

  {
    id: 'roles',
    label: 'sidebar_roles',
    icon: ShieldCheck,
    path: 'roles',
    element: <RolesPage />
  },

  {
    id: "finance",
    label: "sidebar_finance",
    icon: DollarSign,
    path: "finance-group",
    subItems: [
      {
        id: "currencies",
        label: "sidebar_currencies",
        icon: Coins,
        path: "currencies",
        element: <CurrenciesPage />,
      },
      {
        id: "expenses",
        label: "sidebar_expenses",
        icon: CreditCard,
        path: "expenses",
        element: <ExpensesPage />,
      },
      {
        id: "transactions",
        label: "sidebar_transactions",
        icon: Repeat,
        path: "transactions",
        element: <TransactionsPage />,
      },

      {
        id: "transaction-requests",
        label: "TransactionRequests",
        icon: FileQuestion,
        path: "transaction-requests",
        element: <TransactionRequests />,
      },
      {
        id: "ledger",
        label: "sidebar_ledger",
        icon: Scale,
        path: "ledger",
        element: <LedgerPage />,
      }
    ],
  },
  {
    id: "session-requests",
    label: "sidebar_session_requests",
    icon: CalendarClock,
    path: "requests",
    element: <TeacherRequestsPage />,
  },
  // {
  //   id: "session-requests",
  //   label: "sidebar_session_requests",
  //   icon: CalendarClock,
  //   path: "session-requests",
  //   element: <SessionRequestsPage />,
  // },
  {
    id: "chat-monitor",
    label: "sidebar_chat_monitor",
    icon: MessageSquare,
    path: "chat-monitor",
    element: <ChatMonitorPage />,
  },
  {
    id: "support-tickets",
    label: "sidebar_support_tickets",
    icon: LifeBuoy,
    path: "support-tickets",
    element: <SupportTicketsPage />,
  },
  {
    id: "violations",
    label: "sidebar_violations",
    icon: AlertCircle,
    path: "violations",
    element: <ViolationsPage />,
  },
  {
    id: "notifications",
    label: "sidebar_notifications",
    icon: AlertCircle,
    path: "notifications",
    element: <NotificationsPage />,
  },
  {
    id: "settings",
    label: "sidebar_settings",
    icon: Settings,
    path: "settings",
    element: <SettingsPage />,
  },
];
