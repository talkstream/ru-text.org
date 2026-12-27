# Privacy policy of the ru-text service

**In force since 27 December 2026.**

**Who is responsible for the service:** Individual Entrepreneur Arseniy Sergeevich Kamyshev, INN 667115871065, OGRNIP 321665800125595 (registration numbers in Russia). Mail: support@ru-text.org.

## In short

- The service processes your texts in memory while it prepares the answer. It does not store them or write them to its log. Who else sees them on the way is said below.
- The service asks for no name, no email and no phone number. It knows a guest, that is, a person who has connected without a key or a login, by a random number.
- The service does not write down IP addresses. To count requests it keeps a hash of the address, a short fingerprint the address itself cannot be read from, and deletes it within two days.

This policy is about the server you connect to with a button or a key. The ru-text skill, which is installed in an AI tool and has no server, has [a policy of its own](https://ru-text.org/en/privacy/).

## What reaches the server

**Text.** Your AI tool sends the fragment to be checked. On our server a program reads it, not an AI model. Once it has returned the corrected text and the list of remarks, it no longer holds your text in memory. The rest of your conversation with the AI tool does not reach us. If you ask to check words against dictionaries, the service returns a list of words and their usage labels.

**What the program adds.** Some programs send details of their own together with the text. ChatGPT, for example, may send the language, the city and conventional numbers of the person and the conversation. The service does not use them, store them or write them to the log.

**The number of a guest.** When you press “Continue”, the server makes a random number and puts it in a cookie of auth.ru-text.org. It is needed to count the free checks. Beside the number are the date you last used the service, the number of checks on that day and the list of your connections.

The connection page leaves one more cookie in the browser, for 10 minutes: it keeps another site from pressing the button for you.

**A connection.** For every program the server keeps its name, the time of the connection, the permission “to check a text”, a mark of whether it runs on your computer, and hashes of the access keys. The number the program sees is different for every connection: two programs cannot tell by it that they are used by one person.

**A key or a login,** if you have one from us. The server keeps only a hash of the key or of the password, with the date it is valid until. We delete our own copy as soon as the key or the password has been handed to you.

**The address.** An IP address comes with every request. We count how many requests come from one address, and for that we keep its hash made with a random addition, which we change every day and delete within two days. Without the addition the address cannot be restored from the hash; in the history of the storage, described below, it stays for up to 30 days more. One more hash, with an addition of its own, is kept for up to 10 minutes while a program finishes signing in: it tells a program on your computer from a server that ChatGPT, for example, works from.

**The log.** Every request leaves a line in the log: the time, the name of the program, the kind of check, the response code, the duration, and the number of bytes in the request and the answer. It holds no text, no address and no number of a guest; in place of the number there are eight characters of its hash. If a program comes with a key and not through the connection page, the line holds the number we gave with the key; there is no name in it.

The exception is the developer's own keys, made for testing the service: for them the text and the address are written to the log.

## How long it is kept

| what | for how long |
| --- | --- |
| text | while the answer is prepared, a fraction of a second |
| the number of a guest and the counter | 180 days after you last used the service |
| a connection | 30 days without use, or until it is disconnected; its conventional number and time, as long as the number of the guest is kept |
| the hash of a key | until the end of its term and 30 days more, to explain why the key was refused; if a program is connected with the key, as long as that connection lives |
| the hash of a password | until the end of its term |
| the hash of an address | up to two days |
| the log | up to 7 days |
| deleted records in the history of the storage | up to 30 days |

Cloudflare keeps the history of the storage in case of a failure. We turn to it only if data must be restored after an accident.

## Who else sees it

The service runs on the servers of Cloudflare. The request, text included, passes through them, and the company also sees the address of the sender. The server nearest to you usually answers, but it may be in another country. The numbers, the hashes and the counters are also kept on the servers of Cloudflare, and these may be in another country too. [Cloudflare's privacy policy](https://www.cloudflare.com/privacypolicy/).

Your AI tool sees both the text and the answer. What happens to them next is decided by the rules of its owner.

Letters to support@ru-text.org also pass through Cloudflare and then arrive in the developer's mailbox.

We pass data to nobody else, except where the law requires it. There are no ads and no analytics, and we do not sell data.

## Other people's data in a text

A letter or a contract may contain the names, phone numbers and addresses of other people. If you may not pass these data to third parties, remove them before the check. The service will not store the text, but it will pass through the servers of Cloudflare, and these may be in another country.

## How to disconnect, and what is deleted

- Disconnect ru-text in your program. If the program tells the server about it, the connection is closed at once; if it says nothing, in 30 days.
- Delete the cookie of auth.ru-text.org: the number of a guest will no longer be linked to your browser. It is erased 180 days after the last check.
- Write to support@ru-text.org if you have a key or a login: when we get the letter, we will close all your connections. We cannot find a guest by a letter: we do not know which number is yours.

## Changes

The date at the top is the date of this version. We will write about important changes on [ru-text.org](https://ru-text.org/en/) before they take effect.
