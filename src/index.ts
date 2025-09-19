import { Elysia } from "elysia";
import { openapi } from '@elysiajs/openapi'
import {z} from "zod";

import Redis from "ioredis"
import {ulid} from "ulid"
import QRCode from "qrcode";
import {zodToJsonSchema} from "zod-to-json-schema";


const redis =  new Redis({
    host:  process.env.REDIS_HOST as string,
    port: process.env.REDIS_PORT as unknown as  number
})

const FIFTEEN_MINUTES = 60 * 15

const app = new Elysia()
    .use(openapi({provider: "scalar",path: "/api", mapJsonSchema: {
        zod: zodToJsonSchema
        },
    })).headers({
        accept: "application/json",
        "content-type": "application/json"
    })
    .listen(3000)
    .post("/link",  async ({body}) => {
        const {link} = body
        const id = ulid()

        const payload = {
            link,
            createdAt: new Date().toISOString(),
            id
        }

        await redis.setex(id, FIFTEEN_MINUTES,JSON.stringify(payload))

        const shortLink = `http://localhost:3000/link/${id}`

        const qrCode = await QRCode.toDataURL(shortLink)

        return {
            shortLink,
            qrCode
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
            shortLink: z.url(),
            qrCode: z.string().optional()
        })
    }
).get("/link/redirect/:id", async ({params,redirect,status}) => {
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



