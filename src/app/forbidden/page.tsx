import ForbiddenPage from "@/app/forbidden";

export const metadata = {
  title: "403 Akses Ditolak",
};

export default function ExplicitForbiddenRoute() {
  return <ForbiddenPage />;
}
