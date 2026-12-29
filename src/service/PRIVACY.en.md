# Privacy policy of the ru-text service

**In force since 29 December 2026.**

**Who is responsible for the service:** Individual Entrepreneur Arseniy Sergeevich Kamyshev, INN 667115871065, OGRNIP 321665800125595 (registration numbers in Russia). Mail: support@ru-text.org.

## In short

- The service processes your texts in memory while it prepares the answer. It does not store them or write them to its log. Who else sees them on the way is said below.
- The service asks for no name, no email and no phone number. It knows a guest, that is, a person who has connected without a key or a login, by a random number.
- The service does not write down IP addresses. To count requests it keeps a hash of the address, that is, a short fingerprint. The hash is deleted within two days and stays in the history of the storage for up to 30 days more.

This policy is about the server you connect to with a button, a key or a login, and about the check on the page [ru-text.org/en/check/](https://ru-text.org/en/check/). The ru-text skill, which is installed in an AI tool and has no server, has [a policy of its own](https://ru-text.org/en/privacy/).

## What reaches the server

**Text.** Your AI tool sends the fragment to be checked. On our server ordinary code checks it, not an AI model. Once it has returned the corrected text and the list of remarks, the server no longer holds your text in memory. The rest of your conversation with the AI tool does not reach us. If you ask to check words against dictionaries, the service returns a list of words and their usage labels.

**What the program adds.** Some programs send details of their own together with the text. ChatGPT, for example, may send the language, the city and random identifiers of the person and the conversation. The service does not use them, store them or write them to the log.

**The number of a guest.** When you press “Continue”, the server makes a random number and puts it in a cookie of auth.ru-text.org for 180 days. The number is needed to count the free checks. Beside the number are the date you last used the service, the number of checks on that day and the list of your connections.

The connection page leaves one more cookie in the browser, for 10 minutes: it keeps another site from pressing the button for you.

**A connection.** For every program the server keeps its name, the time of the connection, the permission “to check a text”, a mark of whether it runs on your computer, and hashes of the passes the program comes to us with. The passes are changed from time to time. The message with a new pass is kept encrypted until the next change: if the line breaks, the program gets it once more. There is none of your text in this message. The server tells the program not the number of the guest but a separate one, different for every connection: two programs cannot tell by it that they are used by one person.

**A key or a login,** if you have one from us. The server keeps only a hash of the key or of the password, with the date it is valid until. Otherwise it knows of you what it knows of a guest: the date you last used the service, the number of checks on that day and the list of your connections. We keep a list of the keys and logins we have given: the number, the term and the hash of the key, with no names. We delete our own copy of the key or the password as soon as it has been handed to you. If we sent it by mail, it stays in the letter too: with you and in our mailbox, until you ask us to delete the letters.

**The address.** An IP address comes with every request. We count how many requests come from one address, and for that we keep its hash made with a random addition, which we change every day and delete within two days. Without the addition the address cannot be restored from the hash; in the history of the storage, described below, it stays for up to 30 days more. One more hash, made with another addition, is kept for up to 10 minutes while a program finishes signing in: it tells a program on your computer from a server that ChatGPT, for example, works from.

**A check on the site.** On ru-text.org/en/check/ you can paste a text and check it without connecting the server to your AI. When you touch the field, the page asks the ru-text server for a pass that is good once; there is no text in that request. When you press “Check”, the text goes to the server. The server checks it, answers and does not keep it. Each of the two requests leaves a line in the log: the time, the response code, the reason of a refusal, the number of characters and the duration. There is no guest number and no cookie in that line. So that there are enough checks for everybody, the server counts the requests of one address and of one network: it keeps hashes of both for up to two days and does not write the addresses themselves down. The number of a used pass is kept for five minutes, so that it cannot be shown twice; there is no address in that record.

**The log.** Every request of a program leaves a line in the log: the time, the name and version of the program, the kind of request and its number, the response code, the duration, the number of bytes in the request and the answer, and a mark of who has come: a guest, the owner of a key or the owner of a login. A connection leaves lines of its own: the page was shown, the connection was opened, renewed or closed, what was refused and why. The log holds no text, no address and no number of a guest. In place of the number of the guest, the key or the login, and in place of the number of the connection, there are eight characters of a hash. One case is different: if a program comes with a key and not through the connection page, the line holds the number of the key; there is no name in it.

The exception is our own keys, made for testing the service: for them the text and the address are written to the log.

## How long it is kept

| what | for how long |
| --- | --- |
| text | while the answer is prepared, a fraction of a second |
| the number of a guest, the counter and the list of connections; the same for the owner of a key or a login | 180 days after you last used the service |
| a connection | until it is disconnected, or 30 days without use; its random number and the time you connected stay in the list |
| the hash of a key | until the end of its term and 30 days more, to explain why the key was refused; if you connected a program with it, at least 180 days after you last used the service |
| our list of keys and logins | the hash of a key, up to 30 days after the end of its term; the number and the term, with no time limit |
| the hash of a password | until the end of its term; the date it ended is kept as long as the counter |
| the hash of an address and, for the check on the site, of its network | up to two days |
| the number of a used pass of the page of the check | five minutes |
| the log | up to 7 days |
| deleted records in the history of the storage | up to 30 days more |
| letters between us | until you ask us to delete them |

Cloudflare keeps the history of the storage in case of a failure. We turn to it only if data must be restored after an accident.

## Who else sees it

The service runs on the servers of Cloudflare. The request, text included, passes through them, and the company also sees the address of the sender. The server nearest to you usually answers, but it may be in another country. The numbers, the hashes and the counters are also kept on the servers of Cloudflare, and these may be in another country too. [Cloudflare's privacy policy](https://www.cloudflare.com/privacypolicy/).

Your AI tool sees both the text and the answer. What happens to them next is decided by the rules of its owner.

Letters to support@ru-text.org also pass through Cloudflare and then arrive in our mailbox. The mail provider of that mailbox sees them too. Ask us, and we will delete the letters.

We pass data to nobody else, except where the law requires it. There are no ads and no analytics on the server, and we do not sell data. The counter on the pages of ru-text.org is described in the [policy of the site](https://ru-text.org/en/privacy/).

## Other people's data in a text

A letter or a contract may contain the names, phone numbers and addresses of other people. If you may not pass these data to third parties, remove them before the check. The service will not store the text, but the text will still pass through the servers of Cloudflare, and these may be in another country.

## How to disconnect, and what is deleted

- Disconnect ru-text in your program. If the program tells the server about it, the connection is closed at once; if it says nothing, 30 days after you last used the program with ru-text.
- Delete the cookie of auth.ru-text.org: the number of a guest will no longer be linked to your browser. The programs stay connected: they are disconnected separately. The number is erased 180 days after you last used the service.
- If you have a key or a login, write to support@ru-text.org and name the login or the number of the key. When we get the letter, we will close the key or the login and all your connections. When more than three weeks have passed since the end of its term, we can no longer find a key by its number: then disconnect ru-text in your program. We cannot find a guest by a letter: we do not know which number is yours.

## Changes

The date at the top is the date of this version. We will write about important changes on [ru-text.org](https://ru-text.org/en/) before they take effect.
