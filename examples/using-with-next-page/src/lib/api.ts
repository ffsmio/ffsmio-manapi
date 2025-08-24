import { entity, HttpMethod, makeRequests } from "@ffsm/manapi";
import { setApiRequests } from "@ffsm/manapi/react";

process.env.NEXT_PUBLIC_API_BASE_URL = '/api';

export const APIs = makeRequests({
  endpoints: {
    Users: entity({
      login: ["users/login", HttpMethod.POST, "body"],
      getMe: ["users/me", HttpMethod.GET],
      refresh: ["users/refresh", HttpMethod.POST, "body"],
      register: ["users/register", HttpMethod.POST, "body"]
    }),
    Posts: entity({
      create: ["posts", HttpMethod.POST, "body"],
      getAll: ["posts", HttpMethod.GET, "query"],
      getById: ["posts/{id}", HttpMethod.GET],
      update: ["posts/{id}", HttpMethod.PUT, "body"],
      delete: ["posts/{id}", HttpMethod.DELETE]
    }),
  }
});

setApiRequests(APIs);
