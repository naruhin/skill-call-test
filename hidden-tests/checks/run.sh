# run.sh <task>: the hidden tests of the task, then the tests the project had before it.
# Both always run, so that the output names everything that is wrong.

# On Windows and macOS /work is a directory of the host, and reading it is slow.
cp -r . /tmp/result && cd /tmp/result
code=0
node --test --test-reporter=spec "hidden-checks/$1.test.js" || code=1

# The project's own tests as they were: what the agent did to test/ does not count here.
# http-server drops a connection after 120 ms of silence, so on a busy machine a test of the
# project fails now and then. Only one that fails three times in a row is broken.
rm -rf test && cp -r hidden-checks/project-tests test
mkdir -p /tmp/project-tests
ls test/*.test.js | xargs -P 4 -I{} sh -c '
  log="/tmp/project-tests/$(basename {})"
  for try in 1 2 3; do timeout 40 node {} > "$log" 2>&1 && exit 0; done
  echo "project test failed: {}"; grep -A 12 "^ *not ok" "$log" | head -20
' > /tmp/failed.txt || true
if [ -s /tmp/failed.txt ]; then cat /tmp/failed.txt; code=1; else echo "project tests: all passed"; fi
exit $code
