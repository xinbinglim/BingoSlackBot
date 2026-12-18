import { App } from "@slack/bolt";
import { config } from "dotenv";

config();

const app = new App({
    token: process.env.SLACK_BOT_TOKEN!,
    signingSecret: process.env.SLACK_SIGNING_SECRET!,
});

interface BingoRecord {
    count: number;
    lastMessage: string;
}

const bingoTracker = new Map<string, BingoRecord>();

(async () => {
    app.event('member_joined_channel', async({ event, say }) => {
        if (event.channel == process.env.CHANNEL_ID){
            await say(`Bingo <@${event.user}>! welcome to xinbing's lil pc!`)
        }
    });
    app.message(/\bbingo\b/i, async ({ message, say }) => {
        if (message.channel === process.env.CHANNEL_ID &&
            message.subtype === undefined && message.user
        ){
            const current = bingoTracker.get(message.user) || {count: 0, lastMessage: ""};
            bingoTracker.set(message.user, {
                count: current.count + 1,
                lastMessage: message.text || "",
            });
            await say({
                text: `Bingo! You are right!`,
                thread_ts: message.thread_ts || message.ts,
            });}
    });

    // The echo command simply echoes on command
    app.command('/bingo', async ({ command, ack, respond }) => {
    // Acknowledge command request
        await ack();

        const match = command.text.trim().match(/^<@([A-Z0-9]+)(?:\|[^>]+)?>$/);
        if (!match || !match[1]) {
            await respond("Please mention a user, like `/bingo @someone`.");
            return;
        }

        const targetUserId = match[1];
        const record = bingoTracker.get(targetUserId);
        if (!record) {
            await respond(`<@${targetUserId}> hasn't scored any bingos yet!`);

            return;
        }
        await respond({
            response_type: "in_channel",
            text: `<@${targetUserId}> said "bingo" for ${record.count} times \n Latest msg -> ${record.lastMessage}`
        });
    });
    await app.start(process.env.PORT || 3000);
    app.logger.info('Your Slack bot is running!');
})();
