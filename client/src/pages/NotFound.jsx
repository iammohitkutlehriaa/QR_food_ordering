import { useNavigate } from "react-router-dom";
import { UtensilsCrossed } from "lucide-react";
import EmptyState from "../components/EmptyState.jsx";

function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-bg p-4 pt-16">
      <EmptyState
        icon={<UtensilsCrossed size={28} />}
        title="This page isn't on the menu"
        message="The link may be wrong or the page has moved."
        actionLabel="Go home"
        onAction={() => navigate("/")}
      />
    </div>
  );
}

export default NotFound;