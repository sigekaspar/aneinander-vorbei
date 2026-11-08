// Startet Node.js (nodejs-mobile) mit server.js. Ausgaben gehen ins Android-Log (Tag «AneinanderVorbei»).
#include <jni.h>
#include <string>
#include <vector>
#include <cstdlib>
#include <cstring>
#include <pthread.h>
#include <unistd.h>
#include <android/log.h>
#include "node.h"

static int pipe_out[2], pipe_err[2];
static const char *TAG = "AneinanderVorbei";

static void *pump(void *arg) {
    int fd = *(int *)arg; int prio = fd == pipe_err[0] ? ANDROID_LOG_ERROR : ANDROID_LOG_INFO;
    char buf[2048]; ssize_t n;
    while ((n = read(fd, buf, sizeof buf - 1)) > 0) { if (buf[n - 1] == '\n') --n; buf[n] = 0; __android_log_write(prio, TAG, buf); }
    return nullptr;
}

static void redirect() {
    setvbuf(stdout, nullptr, _IONBF, 0); pipe(pipe_out); dup2(pipe_out[1], STDOUT_FILENO);
    setvbuf(stderr, nullptr, _IONBF, 0); pipe(pipe_err); dup2(pipe_err[1], STDERR_FILENO);
    pthread_t a, b;
    pthread_create(&a, nullptr, pump, &pipe_out[0]); pthread_detach(a);
    pthread_create(&b, nullptr, pump, &pipe_err[0]); pthread_detach(b);
}

static std::string str(JNIEnv *env, jstring s) {
    if (!s) return "";
    const char *c = env->GetStringUTFChars(s, nullptr); std::string r(c); env->ReleaseStringUTFChars(s, c); return r;
}

extern "C" JNIEXPORT jint JNICALL
Java_ch_aneinandervorbei_spiel_NodeRunner_startNode(JNIEnv *env, jclass, jobjectArray arguments, jstring dataDir, jstring ipFile) {
    setenv("AV_DATA", str(env, dataDir).c_str(), 1);
    setenv("AV_IPFILE", str(env, ipFile).c_str(), 1);
    setenv("PORT", "8080", 1);

    // Node braucht alle Argumente in einem zusammenhängenden Speicherblock.
    jsize argc = env->GetArrayLength(arguments);
    std::vector<std::string> args;
    size_t total = 0;
    for (jsize i = 0; i < argc; i++) { args.push_back(str(env, (jstring)env->GetObjectArrayElement(arguments, i))); total += args.back().size() + 1; }
    char *block = (char *)calloc(total, 1);
    std::vector<char *> argv; char *p = block;
    for (auto &a : args) { memcpy(p, a.c_str(), a.size()); argv.push_back(p); p += a.size() + 1; }

    redirect();
    return jint(node::Start((int)argc, argv.data()));
}
