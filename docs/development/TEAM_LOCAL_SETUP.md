# Team setup on Windows

Use this guide to prepare a fresh checkout for the root `run-local-stack.ps1`.
The checkout can be anywhere; `D:\Koupreng-invitation_project` is an example.
Keep each developer's database and `.env` local to their computer.

## 1. Install prerequisites once

| Tool | Required configuration |
| --- | --- |
| Git for Windows | `git` available in a new PowerShell window. |
| Java JDK 25 | Install a **JDK**, including `javac`, with both tools on `PATH`. If `JAVA_HOME` is set, it must point to that JDK folder. The runner automatically selects Temurin 25 under `C:\Program Files\Eclipse Adoptium`. |
| Node.js and npm | Node **22.13 or newer within 22.x** matches CI. Node 24.x and 26+ also satisfy the current lockfiles. Node 20 and odd releases below 26 do not satisfy all current tooling. |
| MySQL Server 8.0 and its command line client | Configure TCP port **3306**, remember your local login/password, and start the service. MySQL Workbench alone is insufficient. |
| Python | Optional, for the Telegram worker only; use Python 3.13+ with `venv` and `pip`. |

Official installers: [Git for Windows](https://git-scm.com/downloads/win),
[Eclipse Temurin JDK](https://adoptium.net/installation),
[Node.js](https://nodejs.org/en/download/), and
[MySQL installation on Windows](https://dev.mysql.com/doc/refman/8.0/en/windows-installation.html).
Select Java **25** and Node **22.x** explicitly when downloading.
Reopen PowerShell after installation so it receives the new environment variables.

For example, an existing JDK can be selected for the current terminal:

```powershell
$env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\<your-jdk-25-folder>'
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
java --version
javac --version
node --version
npm.cmd --version
git --version
```

Use Windows Environment Variables to retain `JAVA_HOME` and `PATH` for future
terminals. Maven is downloaded by the committed wrapper; a separate Maven
installation is unnecessary. Docker, Redis, ngrok, Google OAuth, Telegram
credentials, and payment credentials are not needed for the normal local stack.
The local rate limiter uses memory. Email flows need a separate local SMTP
service such as Mailpit on port 1025 if you want to test delivered emails.

## 2. Get the project and start MySQL

Clone the repository using the team's repository URL, or open your existing
Git checkout. Start PowerShell in the root:

```powershell
Set-Location 'D:\Koupreng-invitation_project'
```

Open Windows **Services** (`services.msc`) and start your MySQL service, commonly
`MySQL80`. If you already use Laragon, start its MySQL service instead. Use one
database server on port 3306. Setup checks the port and authenticates the login;
it does not install a database server, change server passwords, or elevate itself.

## 3. Run setup once

Double-click **`Setup-Local.cmd`**, or run:

```powershell
powershell -ExecutionPolicy Bypass -File .\setup-local-stack.ps1
```

On a fresh checkout, enter the password for your **local** MySQL `root` account
at the masked prompt. Press Enter only if that account actually has no password.
For another existing MySQL account:

```powershell
powershell -ExecutionPolicy Bypass -File .\setup-local-stack.ps1 -DatabaseUser koupreng
```

That account must already exist. It needs permission to create `koupreng_db` if
missing and to run the application's DDL/DML migrations in that database. Ask the
team's database maintainer to provision it if necessary. A new local password
must avoid whitespace, quotes, backslashes, and `#`, because the root `.env` is
shared by PowerShell, Vite dotenv, and Spring's Java properties loader.

Setup performs these steps:

1. Checks the checkout, JDK 25, compatible Node, Git, and npm.
2. For a new checkout, prepares `.env` from `.env.example` with your local database
   login, unique random secrets, localhost URLs, and optional social/bot login disabled.
   An existing `.env` is validated and kept unchanged; repair any reported values privately.
3. Authenticates MySQL and creates the configured database only if missing. It
   leaves existing tables and records intact. Flyway runs when the backend starts.
4. Installs both frontends with `npm ci` from their committed lockfiles. This
   replaces local `node_modules` and leaves the lockfiles unchanged.
5. Downloads/checks Maven through `apps/backend/mvnw.cmd --version`.

The new `.env` is saved after the database check succeeds. Keep it private;
it is ignored by Git. Do not share another developer's `.env` or a production
configuration. New local setup retains `FIRST_USER_ADMIN_ENABLED=false` and
`ENFORCE_PACKAGE_POLICY=true` from the example.

To use a MySQL client installed outside the usual directories:

```powershell
powershell -ExecutionPolicy Bypass -File .\setup-local-stack.ps1 -MySqlClient 'D:\tools\mysql\bin\mysql.exe'
```

## 4. Start the stack each day

Keep MySQL running, then run from the project root:

```powershell
powershell -ExecutionPolicy Bypass -File .\run-local-stack.ps1 -NoNgrok
```

| Service | Address |
| --- | --- |
| User application | <http://localhost:5173> |
| Admin application | <http://localhost:5174> |
| Backend API | <http://localhost:8080> |
| Backend readiness | <http://localhost:8080/actuator/health/readiness> |
| Local API documentation | <http://localhost:8080/docs> |

The first backend startup can take several minutes while Maven downloads
dependencies, compiles the application, and Flyway creates the schema. Wait for
the backend readiness message, followed by each frontend's readiness message.
Keep the terminal open. Press **Ctrl+C** in that terminal to stop the stack.
MySQL started separately through Services/Laragon stays running.

The current runner frees ports **8080, 5173, and 5174** by terminating processes
using them, including during cleanup. Stop another project's services yourself
before launching this stack. Use these standard ports: the runner's readiness
checks are fixed to them.

Other supported startup modes:

```powershell
# Backend plus user application
powershell -ExecutionPolicy Bypass -File .\run-local-stack.ps1 -UserOnly

# Backend plus admin application
powershell -ExecutionPolicy Bypass -File .\run-local-stack.ps1 -AdminOnly

# Show all runner options
powershell -ExecutionPolicy Bypass -File .\run-local-stack.ps1 -Help
```

With `SPRING_PROFILES_ACTIVE=dev` and `DEV_SAMPLE_DATA_ENABLED=true` (the fresh
setup defaults), the existing backend initializer creates these local fixtures:

| Application | Email | Password |
| --- | --- | --- |
| User | `demo@koupreng.local` | `DemoPass123!` |
| Admin | `admin.demo@koupreng.local` | `AdminDemoPass123!` |

These are public development fixtures from
[`DevSampleData.java`](../../apps/backend/src/main/java/com/koupreng/backend/dev/DevSampleData.java).
They become available only after the backend finishes initialization. They are
not team or production credentials.

## 5. Check, update, or prepare the optional worker

Read-only setup checks authenticate MySQL and check installed frontend dependencies;
they do not start the application, install packages, write `.env`, or change the schema:

```powershell
powershell -ExecutionPolicy Bypass -File .\setup-local-stack.ps1 -Check
```

After pulling changes to frontend lockfiles, rerun the normal setup command.
Use `-SkipInstall` only when the existing frontend dependencies are current.

To prepare the Python worker dependencies:

```powershell
powershell -ExecutionPolicy Bypass -File .\setup-local-stack.ps1 -WithBot
powershell -ExecutionPolicy Bypass -File .\setup-local-stack.ps1 -Check -WithBot
```

This creates `apps/telegram-bot/.venv` and installs its pinned `requirements.txt`.
Bot identities and webhook secrets must be configured separately using dedicated
development bots; see [the worker guide](../../apps/telegram-bot/README.md).
`run-local-stack.ps1 -Bot` starts the worker on port 8000 after configuration.
The plain stack launcher does not register Telegram webhooks or prepare Mini App
builds. For that separate workflow, see
[Telegram startup](../telegram/STARTUP_AND_NGROK.md).

## Troubleshooting

| Error | Resolution |
| --- | --- |
| Script execution is disabled | Use the exact `powershell -ExecutionPolicy Bypass -File ...` command above, or `Setup-Local.cmd`. This applies to that process only; no permanent execution-policy change is made. Organization policy may still require your administrator. |
| Missing or wrong Java | Install JDK 25, check `JAVA_HOME` and `java --version`, reopen PowerShell. If Temurin 25 is installed in its standard folder, both setup and the runner select it automatically. |
| Wrong Node version | Select Node 22.13+ within 22.x (the CI line), or supported 24.x/26+. Reopen PowerShell after changing Node installations. |
| MySQL port closed | Start the local MySQL service and check that it listens on 3306. Setup does not start or restart it. |
| MySQL client missing | Install the command line client or supply `-MySqlClient` with its full path. |
| MySQL login/query failed | Check `DB_USERNAME`/`DB_PASSWORD` privately in root `.env`, or the credentials entered on first setup. The login needs access to the configured local database. |
| Missing/placeholder secret | Set a unique random `JWT_SECRET` of at least 64 characters and an `ADMIN_PAYMENT_SECRET` in your existing `.env`; setup never silently rotates existing values. |
| Quoted `.env` value | Use plain `KEY=value` syntax. Quotes become literal characters in Spring's Java properties import. |
| `npm ci` failed | Read the npm error, check Node and registry/proxy access, then rerun setup. If a committed lockfile disagrees with its manifest, report it to the team instead of deleting lockfiles. |
| Maven download failed | Check network/proxy access to the distribution URL in `apps/backend/.mvn/wrapper/maven-wrapper.properties` and repositories used by Maven. The wrapper is authoritative. |
| Flyway checksum or migration failure | Save the actual backend error and ask the team to reconcile source/database history. Do not edit applied migrations, run `repair`, or delete your database to hide the failure. |
| Backend readiness timed out | Read backend output for the first real error. Check DB authentication, Java, Maven downloads, and Flyway before retrying. Setup checks do not prove application startup. |
| Login/sample accounts unavailable | Confirm the backend completed startup in the `dev` profile and sample data is enabled. Admin access still follows backend authorization. |
| Email does not arrive | Configure/run local SMTP on port 1025, or use an approved development SMTP service. The core stack does not start Mailpit. |

When reporting a problem, share the failing command, tool versions, and redacted
error text. Keep `.env`, passwords, access tokens, and bot secrets out of chat and Git.
