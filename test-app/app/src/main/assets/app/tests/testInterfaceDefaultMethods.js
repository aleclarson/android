describe("Tests Java 8 default methods support", function () {

    var originalTimeout;
    beforeEach(function () {
        originalTimeout = jasmine.DEFAULT_TIMEOUT_INTERVAL;
        jasmine.DEFAULT_TIMEOUT_INTERVAL = 30000;
    });
    afterEach(function () {
        jasmine.DEFAULT_TIMEOUT_INTERVAL = originalTimeout;
    });

    it("Test default method overrides in extending classes", function () {
        var firstGen = new com.tns.tests.interfaces.defaultmethods.impl.FirstGeneration();
        expect(firstGen.grow()).toBe("first generation grow");

        var secondGeneration = new com.tns.tests.interfaces.defaultmethods.impl.SecondGeneration();
        expect(secondGeneration.grow()).toBe("second generation grow");
    })

    it("Test default method overrides in interfaces chain", function () {
        var producer = new com.tns.tests.interfaces.defaultmethods.impl.CarProducerImpl();
        expect(producer.produce()).toBe("default produce in CarProducer");
    })

    it("should call supplied JS implementation for a default interface method", function () {
        var producer = new com.tns.tests.interfaces.defaultmethods.contract.Producer({
            produce: function () {
                return "js produce";
            }
        });
        expect(producer.produce()).toBe("js produce");
    })

    it("should not route an unsupplied default interface method to JavaScript", function () {
        var producer = new com.tns.tests.interfaces.defaultmethods.contract.Producer({});
        var threw = false;
        try {
            producer.produce();
        } catch (e) {
            threw = true;
        }
        expect(threw).toBe(true);
    })

    it("should call supplied JS implementation for an inherited default interface method", function () {
        var producer = new com.tns.tests.interfaces.defaultmethods.contract.CarProducer({
            produce: function () {
                return "js car produce";
            }
        });
        expect(producer.produce()).toBe("js car produce");
    })

    it("should call supplied JS implementation for a default on an extending class", function () {
        var Car = com.tns.tests.interfaces.defaultmethods.impl.CarProducerImpl.extend({
            produce: function () {
                return "js impl produce";
            }
        });

        var instance = new Car();
        expect(instance.produce()).toBe("js impl produce");
    })

    it("should call supplied JS implementation on a class-plus-interface proxy", function () {
        var ListenerObject = java.lang.Object.extend({
            interfaces: [com.google.android.exoplayer2.Player.Listener],
            onIsPlayingChanged: function (isPlaying) {
                return isPlaying;
            }
        });

        var instance = new ListenerObject();
        expect(instance.onIsPlayingChanged(true)).toBe(true);
    })

    it("should deliver ExoPlayer Player.Listener default interface callbacks", function (done) {
        var context = com.tns.NativeScriptApplication.getInstance();

        var states = [];
        var isPlaying = false;
        var firstFrame = false;
        var errors = [];

        var listener = new com.google.android.exoplayer2.Player.Listener({
            onPlaybackStateChanged: function (state) {
                states.push(state);
            },
            onIsPlayingChanged: function (playing) {
                if (playing) {
                    isPlaying = true;
                }
            },
            onRenderedFirstFrame: function () {
                firstFrame = true;
            }
        });

        var player = new com.google.android.exoplayer2.ExoPlayer.Builder(context).build();
        var surfaceTexture = new android.graphics.SurfaceTexture(0);
        var surface = new android.view.Surface(surfaceTexture);
        player.setVideoSurface(surface);
        player.addListener(listener);

        var clipPath = com.tns.tests.MediaTestHelper.copyAssetToFiles("app/tests/clip.mp4");
        player.setMediaItem(com.google.android.exoplayer2.MediaItem.fromUri("file://" + clipPath));
        player.prepare();
        player.play();

        var checks = 0;
        var playbackTimer = setInterval(function () {
            checks++;
            if (firstFrame && isPlaying && states.indexOf(3) !== -1) {
                clearInterval(playbackTimer);
                player.release();
                surface.release();
                surfaceTexture.release();

                var errorStates = [];
                var errorListener = new com.google.android.exoplayer2.Player.Listener({
                    onPlaybackStateChanged: function (state) {
                        errorStates.push(state);
                    },
                    onPlayerError: function (error) {
                        errors.push(error);
                    }
                });
                var failingPlayer = new com.google.android.exoplayer2.ExoPlayer.Builder(context).build();
                failingPlayer.addListener(errorListener);
                failingPlayer.setMediaItem(com.google.android.exoplayer2.MediaItem.fromUri("file:///nonexistent/missing.mp4"));
                failingPlayer.prepare();

                var errorChecks = 0;
                var errorTimer = setInterval(function () {
                    errorChecks++;
                    if (errors.length > 0 || errorChecks > 50) {
                        clearInterval(errorTimer);
                        failingPlayer.release();
                        expect(states.indexOf(2)).not.toBe(-1);
                        expect(states.indexOf(3)).not.toBe(-1);
                        expect(isPlaying).toBe(true);
                        expect(firstFrame).toBe(true);
                        expect(errors.length).toBeGreaterThan(0);
                        expect(errorStates.length).toBeGreaterThan(0);
                        done();
                    }
                }, 100);
            } else if (checks > 100) {
                clearInterval(playbackTimer);
                player.release();
                surface.release();
                surfaceTexture.release();
                expect(firstFrame).toBe(true);
                done();
            }
        }, 100);
    })
})
