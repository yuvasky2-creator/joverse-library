import { SERVICES } from "../../shared/content";
import type { Service, StudioMap } from "../../shared/content";
import { useData } from "./api";

export interface SiteContent {
  maps: StudioMap[];
  services: Service[];
}

export const useSite = () => useData<SiteContent>("/api/site");

/** Harga bawaan langsung tampil, lalu diganti harga terbaru dari Portal Staf bila ada. */
export const useServices = (): Service[] => useSite().data?.services ?? SERVICES;
