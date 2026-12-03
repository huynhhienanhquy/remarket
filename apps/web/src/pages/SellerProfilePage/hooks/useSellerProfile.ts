import { useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiForQuery } from "@/services/api";
import { queryKeys } from "@/config/queryClient";
import { useSession } from "@/contexts/SessionContext";
import { loginPathFor } from "@/config/route/guards";
import { urlPage } from "@/utils/urlPage";

type SellerProfileTab = "products" | "reviews";

/**
 * Owns seller-profile tabs, paginated data and favorite actions; inactive tab queries stay disabled.
 * Called once by the route component; hook order and handlers match the original page.
 */
export function useSellerProfile() {
  const { id = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { viewer, status } = useSession();
  const [reportOpen, setReportOpen] = useState(false);

  const tab: SellerProfileTab = searchParams.get("tab") === "reviews" ? "reviews" : "products";
  const page = urlPage(searchParams.get("page"));

  const profile = useQuery({
    queryKey: queryKeys.profile(id),
    queryFn: ({ signal }) => apiForQuery(signal).profiles.publicProfile(id),
    enabled: id !== "" && status === "ready",
  });

  const products = useQuery({
    queryKey: queryKeys.profileProducts(id, page),
    queryFn: ({ signal }) => apiForQuery(signal).profiles.products(id, page),
    enabled: id !== "" && tab === "products" && status === "ready",
  });

  const reviews = useQuery({
    queryKey: queryKeys.userReviews(id, page),
    queryFn: ({ signal }) => apiForQuery(signal).reviews.publicList(id, page),
    enabled: id !== "" && tab === "reviews" && status === "ready",
  });

  const favorites = useMutation({
    mutationFn: ({ productId, on }: { productId: string; on: boolean }) =>
      api.favorites.set(productId, on),
    onSettled: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ["products"] }),
      queryClient.invalidateQueries({ queryKey: ["favorites"] }),
      queryClient.invalidateQueries({ queryKey: ["ai-products"] }),
    ]),
  });

  function setTab(next: SellerProfileTab) {
    const params = new URLSearchParams(searchParams);
    params.set("tab", next);
    params.delete("page");
    setSearchParams(params, { replace: true });
  }

  function toggleFavorite(productId: string, on: boolean) {
    if (!viewer) {
      navigate(loginPathFor(`/users/${id}`, searchParams.toString()));
      return;
    }
    favorites.mutate({ productId, on });
  }
  return {
    id,
    searchParams,
    setSearchParams,
    navigate,
    viewer,
    reportOpen,
    setReportOpen,
    tab,
    page,
    profile,
    products,
    reviews,
    setTab,
    toggleFavorite,
  };
}
