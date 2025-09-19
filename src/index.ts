import { Elysia } from "elysia";
import { openapi } from '@elysiajs/openapi'
import {z} from "zod";

import Redis from "ioredis"
import {ulid} from "ulid"


const redis =  new Redis({
    host:  process.env.REDIS_HOST as string,
    port: process.env.REDIS_PORT as unknown as  number
})

const app = new Elysia()
    .use(openapi({provider: "scalar",path: "/api"}))
    .listen(3000)
    .post("/link",  async ({body}) => {
        const {link} = body

        const id = ulid()

        const payload = {
            link,
            createdAt: new Date().toISOString(),
            id
        }

        await redis.set(id, JSON.stringify(payload))

        const shortLink = `http://localhost:3000/link/${id}`

        return {
            shortLink
        }
    } ,
    {
        detail: {
            tags: ["link"],
            description: "Create a new dynamic link",
        },
        body: z.object({
            link: z.url()
        }),
        response: z.object({
            shortLink: z.url()
        })
    }
).get("/link/:id", async ({params,redirect,status}) => {

        const {id} = params

        const data = await redis.get(id)

        if(!data) {
            return status(400, "link not found")
        }

        const payload = JSON.parse(data) as {link: string, createdAt: string, id: string}

        return redirect(payload.link)


    }, {

    detail: {
        description: "Redirect to the original link",
        tags: ["link"]
    },
        params: z.object({
            id: z.ulid()
        })

    })



