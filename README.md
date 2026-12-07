This is a new [**React Native**](https://reactnative.dev) project, bootstrapped using [`@react-native-community/cli`](https://github.com/react-native-community/cli).

# Getting Started

> **Note**: Make sure you have completed the [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

## Step 1: Start Metro

First, you will need to run **Metro**, the JavaScript build tool for React Native.

To start the Metro dev server, run the following command from the root of your React Native project:

```sh
# Using npm
npm start

# OR using Yarn
yarn start
```

## Step 2: Build and run your app

With Metro running, open a new terminal window/pane from the root of your React Native project, and use one of the following commands to build and run your Android or iOS app:

### Android

```sh
# Using npm
npm run android

# OR using Yarn
yarn android
```

### iOS

For iOS, remember to install CocoaPods dependencies (this only needs to be run on first clone or after updating native deps).

The first time you create a new project, run the Ruby bundler to install CocoaPods itself:

```sh
bundle install
```

Then, and every time you update your native dependencies, run:

```sh
bundle exec pod install
```

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [docs](https://reactnative.dev/docs/getting-started).

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.

## Using another backend

The feed only needs an `IListingsRepository`; pass one as
`<App repository={...} />` and Supabase is never used. Pass the student's
programme code as `<App program="D" />` to filter the feed and show that
programme's committee tab (omit it when no student is signed in). See
[docs/backend-contract.md](docs/backend-contract.md) for the data shape and
the access rules any backend must enforce.

## Database access and admin login

`supabase/schema.sql` (safe to re-run in the dashboard's SQL editor) sets
who may do what:

- **Mobile app** (anon key): reads `published` listings only.
- **chalmers-admin** (signed-in users): reads, creates, edits and deletes
  all listings, and uploads images to the `media` bucket.

Admin accounts are created by hand, never self-registered:

1. Dashboard -> Authentication -> Sign In / Providers: turn off
   "Allow new users to sign up" and keep the Email provider enabled.
2. Dashboard -> Authentication -> Users -> Add user: create each admin
   with email + password ("Auto Confirm User" ticked).

Any signed-in user of this Supabase project counts as an admin, so don't
enable student sign-in on the same project without first adding an
admins table to the policies (see the comment in `schema.sql`).

## Known gaps / extension points

- **No auth/session identity** - `IListingsRepository` assumes an
  already-configured Supabase client (anon key, no per-user session).
  A real auth requirement would add a parameter to
  `createSupabaseListingsRepository`, not something swapping
  implementations gives you for free.
- **No write path for the external submission form** - the "Utomstående
  får fylla i ett formulär för att skapa annons" feature from the
  original spec isn't built; `IListingsRepository` only has
  `fetchAllListings`.
