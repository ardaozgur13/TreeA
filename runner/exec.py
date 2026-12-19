"""Linux child process. Load the syscall filter before compiling untrusted code."""
import ctypes
import errno
import os
import resource
import sys

# These modules are available after filesystem access is disabled.
import collections
import decimal
import fractions
import functools
import itertools
import math
import statistics


def restrict():
    for key, limit in [
        (resource.RLIMIT_CORE, 0), (resource.RLIMIT_FSIZE, 0),
        (resource.RLIMIT_AS, 128 * 1024 * 1024), (resource.RLIMIT_NOFILE, 16),
        (resource.RLIMIT_NPROC, 0),
    ]:
        resource.setrlimit(key, (limit, limit))

    lib = ctypes.CDLL("libseccomp.so.2")
    lib.seccomp_init.restype = ctypes.c_void_p
    lib.seccomp_init.argtypes = [ctypes.c_uint32]
    lib.seccomp_syscall_resolve_name.argtypes = [ctypes.c_char_p]
    lib.seccomp_rule_add.argtypes = [
        ctypes.c_void_p, ctypes.c_uint32, ctypes.c_int, ctypes.c_uint
    ]
    lib.seccomp_load.argtypes = [ctypes.c_void_p]
    lib.seccomp_release.argtypes = [ctypes.c_void_p]
    # SCMP_ACT_ERRNO(EPERM) by default. No open, socket, fork or exec.
    ctx = lib.seccomp_init(0x00050000 | errno.EPERM)
    if not ctx:
        raise RuntimeError
    try:
        for name in (
            "read write close brk mmap munmap mremap mprotect madvise futex "
            "rt_sigaction rt_sigprocmask rt_sigreturn sigaltstack "
            "clock_gettime getrandom exit exit_group"
        ).split():
            number = lib.seccomp_syscall_resolve_name(name.encode())
            if number < 0 or lib.seccomp_rule_add(ctx, 0x7FFF0000, number, 0):
                raise RuntimeError
        if lib.seccomp_load(ctx):
            raise RuntimeError
    finally:
        lib.seccomp_release(ctx)


if __name__ == "__main__":
    if os.geteuid() == 0:
        sys.exit(1)
    source = sys.stdin.buffer.read(2401)
    if len(source) > 2400:
        sys.exit(1)
    restrict()
    try:
        exec(compile(source.decode("utf-8"), "<step>", "exec"), {"__name__": "__main__"})
    except BaseException:
        os._exit(1)
    os._exit(0)
