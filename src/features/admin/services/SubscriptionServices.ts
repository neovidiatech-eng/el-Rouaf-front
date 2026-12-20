import api from "../../../lib/axios";
import { SubscriptionData } from "../../../types/subscription";

export const getSubscription = async (): Promise<SubscriptionData[]> => {
    const response = await api.get("/subscription/");
    const payload = response.data?.data ?? response.data;
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.subscriptions)) return payload.subscriptions;
    return [];
};



export const renewSubscription = async ( studentId: string, plan_id: string) => {
  const response = await api.post( `/subscription/renew/${studentId}`,{plan_id});
  return response.data;
};
