#import <CoreBluetooth/CoreBluetooth.h>
#import <UIKit/UIKit.h>

#include <math.h>

#include "mk40_packet.h"
#include "mk40_program_lease.h"

enum {
    BWTechnicForegroundRequired = -1,
    BWTechnicManualActive = -2,
    BWTechnicBluetoothUnavailable = -3,
    BWTechnicBindRequired = -4,
    BWTechnicPending = 0,
    BWTechnicReady = 1,
};

enum {
    BWTechnicBeginBind,
    BWTechnicBindStatus,
    BWTechnicDrive,
    BWTechnicCancelBind,
};

@interface BWTechnicRemote : UIViewController <CBPeripheralManagerDelegate>
- (BOOL)beginManual;
- (int32_t)programAction:(int32_t)action outputs:(const int8_t *)outputs;
@end

@implementation BWTechnicRemote {
    CBPeripheralManager *_radio;
    NSMutableArray<UIButton *> *_motorButtons;
    UIButton *_bindButton;
    UILabel *_status;
    UISlider *_power;
    NSMutableOrderedSet<UIButton *> *_pressed;
    int8_t _outputs[4];
    uint16_t _transmitter;
    BOOL _bound;
    BOOL _binding;
    BOOL _programBindRequested;
    NSData *_requestedPacket;
    NSData *_startingPacket;
    NSUInteger _bindAttempt;
    BOOL _manual;
    NSTimer *_watchdog;
    MK40ProgramLease _programLease;
}

- (UIButton *)button:(NSString *)title action:(SEL)action {
    UIButton *button = [UIButton buttonWithType:UIButtonTypeSystem];
    [button setTitle:title forState:UIControlStateNormal];
    if (action) [button addTarget:self action:action forControlEvents:UIControlEventTouchUpInside];
    [button.heightAnchor constraintGreaterThanOrEqualToConstant:44].active = YES;
    return button;
}

- (void)viewDidLoad {
    [super viewDidLoad];
    self.title = @"Mould King 4.0";
    self.view.backgroundColor = UIColor.systemBackgroundColor;
    self.navigationItem.rightBarButtonItem =
        [[UIBarButtonItem alloc] initWithBarButtonSystemItem:UIBarButtonSystemItemDone
                                                    target:self action:@selector(closePanel)];

    UIScrollView *scroll = [[UIScrollView alloc] init];
    scroll.translatesAutoresizingMaskIntoConstraints = NO;
    [self.view addSubview:scroll];
    UILayoutGuide *safe = self.view.safeAreaLayoutGuide;
    [NSLayoutConstraint activateConstraints:@[
        [scroll.leadingAnchor constraintEqualToAnchor:safe.leadingAnchor],
        [scroll.trailingAnchor constraintEqualToAnchor:safe.trailingAnchor],
        [scroll.topAnchor constraintEqualToAnchor:safe.topAnchor],
        [scroll.bottomAnchor constraintEqualToAnchor:safe.bottomAnchor]
    ]];

    UIStackView *controls = [[UIStackView alloc] init];
    controls.axis = UILayoutConstraintAxisVertical;
    controls.spacing = 12;
    controls.translatesAutoresizingMaskIntoConstraints = NO;
    [scroll addSubview:controls];
    UILayoutGuide *content = scroll.contentLayoutGuide;
    [NSLayoutConstraint activateConstraints:@[
        [controls.leadingAnchor constraintEqualToAnchor:content.leadingAnchor constant:20],
        [controls.trailingAnchor constraintEqualToAnchor:content.trailingAnchor constant:-20],
        [controls.topAnchor constraintEqualToAnchor:content.topAnchor constant:20],
        [controls.bottomAnchor constraintEqualToAnchor:content.bottomAnchor constant:-20],
        [controls.widthAnchor constraintEqualToAnchor:scroll.frameLayoutGuide.widthAnchor constant:-40]
    ]];

    _pressed = [[NSMutableOrderedSet alloc] init];
    _motorButtons = [[NSMutableArray alloc] init];
    _status = [[UILabel alloc] init];
    _status.numberOfLines = 0;
    _status.text = @"Waiting for Bluetooth…";
    [controls addArrangedSubview:_status];
    _bindButton = [self button:@"Bind MK 4.0" action:@selector(bindBox)];
    [controls addArrangedSubview:_bindButton];

    UILabel *powerLabel = [[UILabel alloc] init];
    powerLabel.text = @"Motor power";
    [controls addArrangedSubview:powerLabel];
    _power = [[UISlider alloc] init];
    _power.minimumValue = 1;
    _power.maximumValue = 7;
    _power.value = 3;
    _power.accessibilityLabel = powerLabel.text;
    [_power addTarget:self action:@selector(updateOutputs) forControlEvents:UIControlEventValueChanged];
    [controls addArrangedSubview:_power];

    for (NSInteger port = 0; port < 4; ++port) {
        UIStackView *row = [[UIStackView alloc] init];
        row.distribution = UIStackViewDistributionFillEqually;
        NSString *name = [NSString stringWithFormat:@"Port %C", (unichar)('A' + port)];
        for (NSInteger direction = 0; direction < 2; ++direction) {
            NSString *label = [NSString stringWithFormat:@"%@ %@", name, direction ? @"−" : @"+"];
            UIButton *button = [self button:label action:NULL];
            button.tag = port * 2 + direction;
            button.accessibilityLabel =
                [NSString stringWithFormat:@"%@ %@", name, direction ? @"reverse" : @"forward"];
            [button addTarget:self action:@selector(press:) forControlEvents:UIControlEventTouchDown];
            [button addTarget:self action:@selector(release:)
             forControlEvents:UIControlEventTouchUpInside | UIControlEventTouchUpOutside |
                              UIControlEventTouchCancel | UIControlEventTouchDragExit];
            [_motorButtons addObject:button];
            [row addArrangedSubview:button];
        }
        [controls addArrangedSubview:row];
    }
    [controls addArrangedSubview:[self button:@"Stop all" action:@selector(stopAll)]];

    [self prepareRadio];
    [self peripheralManagerDidUpdateState:_radio];
}

- (void)prepareRadio {
    if (_radio) return;
    NSUserDefaults *defaults = NSUserDefaults.standardUserDefaults;
    _transmitter = (uint16_t)[defaults integerForKey:@"BWTechnicTransmitter"];
    if (!_transmitter) {
        _transmitter = (uint16_t)(1 + arc4random_uniform(UINT16_MAX));
        [defaults setInteger:_transmitter forKey:@"BWTechnicTransmitter"];
    }
    _radio = [[CBPeripheralManager alloc] initWithDelegate:self queue:nil];
    [NSNotificationCenter.defaultCenter addObserver:self selector:@selector(resignActive:)
                                               name:UIApplicationWillResignActiveNotification object:nil];
}

- (void)viewWillDisappear:(BOOL)animated {
    [super viewWillDisappear:animated];
    [self stopAll];
}

- (void)refreshControls {
    _bindButton.enabled = _radio.state == CBManagerStatePoweredOn && !_binding;
    for (UIButton *button in _motorButtons) button.enabled = _bound;
}

- (void)advertiseBind:(BOOL)bind {
    if (_radio.state != CBManagerStatePoweredOn) return;
    uint8_t bytes[MK40_AD_BYTES];
    mk40_ios_packet(bind, _transmitter, _outputs, bytes);
    _requestedPacket = [NSData dataWithBytes:bytes length:sizeof(bytes)];
    [self startRequestedAdvertisement];
}

- (void)startRequestedAdvertisement {
    if (_startingPacket || !_requestedPacket || _radio.state != CBManagerStatePoweredOn) return;
    _startingPacket = _requestedPacket;
    const uint8_t *bytes = _startingPacket.bytes;
    NSMutableArray<CBUUID *> *uuids = [[NSMutableArray alloc] initWithCapacity:MK40_AD_BYTES / 2];
    for (size_t i = 0; i < MK40_AD_BYTES; i += 2) {
        const uint8_t uuid[] = {bytes[i + 1], bytes[i]};
        [uuids addObject:[CBUUID UUIDWithData:[NSData dataWithBytes:uuid length:sizeof(uuid)]]];
    }
    [_radio stopAdvertising];
    [_radio startAdvertising:@{CBAdvertisementDataServiceUUIDsKey: uuids}];
}

- (void)bindBox {
    if (_bindButton.enabled) [self beginBind];
}

- (void)beginBind {
    _programBindRequested = NO;
    [self stopAll];
    _bound = NO;
    _binding = YES;
    [_pressed removeAllObjects];
    memset(_outputs, 0, sizeof(_outputs));
    ++_bindAttempt;
    [self refreshControls];
    _status.text = @"Sending the bind signal…";
    [self advertiseBind:YES];
}

- (void)peripheralManagerDidStartAdvertising:(CBPeripheralManager *)peripheral
                                      error:(NSError *)error {
    if (!_startingPacket) {
        if (!_requestedPacket && peripheral.state == CBManagerStatePoweredOn) [peripheral stopAdvertising];
        return;
    }
    BOOL superseded = ![_startingPacket isEqualToData:_requestedPacket];
    _startingPacket = nil;
    if (superseded) {
        [self startRequestedAdvertisement];
        return;
    }
    if (error) {
        [self resetRadio];
        _status.text = @"Bluetooth advertising failed. Try binding again.";
        return;
    }
    if (!_binding) return;
    NSUInteger attempt = _bindAttempt;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC), dispatch_get_main_queue(), ^{
        if (!self->_binding || self->_bindAttempt != attempt) return;
        self->_binding = NO;
        self->_bound = YES;
        self->_status.text = @"Bind signal sent. Hold a port button to test it.";
        [self advertiseBind:NO];
        [self refreshControls];
    });
}

- (void)peripheralManagerDidUpdateState:(CBPeripheralManager *)peripheral {
    if (peripheral.state == CBManagerStatePoweredOn) {
        if (_programBindRequested) {
            [self beginBind];
            return;
        }
        _status.text = @"Power on the MK 4.0 box and tap Bind.";
    } else {
        BOOL waiting = _programBindRequested &&
            (peripheral.state == CBManagerStateUnknown || peripheral.state == CBManagerStateResetting);
        [self resetRadio];
        _programBindRequested = waiting;
        switch (peripheral.state) {
            case CBManagerStatePoweredOff: _status.text = @"Turn on Bluetooth to bind."; break;
            case CBManagerStateUnauthorized: _status.text = @"Allow Bluetooth access in Settings."; break;
            case CBManagerStateUnsupported: _status.text = @"Bluetooth advertising is unavailable."; break;
            default: _status.text = @"Waiting for Bluetooth…"; break;
        }
    }
    [self refreshControls];
}

- (void)press:(UIButton *)button {
    if (!_bound) return;
    [_pressed addObject:button];
    [self updateOutputs];
}

- (void)release:(UIButton *)button {
    [_pressed removeObject:button];
    [self updateOutputs];
}

- (void)updateOutputs {
    if (!_bound) return;
    int8_t desired[4] = {0};
    for (UIButton *button in _pressed) {
        int8_t value = (int8_t)lroundf(_power.value);
        desired[button.tag / 2] = (button.tag % 2) ? -value : value;
    }
    [self advertiseOutputs:desired];
}

- (void)advertiseOutputs:(const int8_t *)desired {
    if (memcmp(_outputs, desired, sizeof(_outputs)) == 0) return;
    memcpy(_outputs, desired, sizeof(_outputs));
    [self advertiseBind:NO];
}

- (void)cancelWatchdog {
    [_watchdog invalidate];
    _watchdog = nil;
    mk40_program_clear(&_programLease);
}

- (void)stopAll {
    [self cancelWatchdog];
    [_pressed removeAllObjects];
    [self updateOutputs];
}

- (void)expireProgram {
    [self stopAll];
    _bound = NO;
}

- (void)programTimedOut:(NSTimer *)timer {
    if (timer == _watchdog) [self expireProgram];
}

- (void)cancelProgramBinding {
    _programBindRequested = NO;
    _binding = NO;
    if (_bound) [self expireProgram];
    else [self resetRadio];
}

- (BOOL)beginManual {
    if (_manual) return NO;
    [self cancelProgramBinding];
    _manual = YES;
    [self prepareRadio];
    [self peripheralManagerDidUpdateState:_radio];
    return YES;
}

- (int32_t)programAction:(int32_t)action outputs:(const int8_t *)outputs {
    if (action == BWTechnicCancelBind) {
        if (!_manual) [self cancelProgramBinding];
        return BWTechnicReady;
    }
    if (_manual) return BWTechnicManualActive;
    if (UIApplication.sharedApplication.applicationState != UIApplicationStateActive) {
        return BWTechnicForegroundRequired;
    }
    [self prepareRadio];
    CBManagerState state = _radio.state;
    if (action == BWTechnicBeginBind) {
        if (state == CBManagerStateUnknown || state == CBManagerStateResetting) {
            _programBindRequested = YES;
            return BWTechnicReady;
        }
        if (state != CBManagerStatePoweredOn) return BWTechnicBluetoothUnavailable;
        [self beginBind];
        return BWTechnicReady;
    }
    if (action == BWTechnicBindStatus) {
        if (_programBindRequested || _binding) return BWTechnicPending;
        if (state != CBManagerStatePoweredOn) return BWTechnicBluetoothUnavailable;
        return _bound ? BWTechnicReady : BWTechnicBindRequired;
    }

    if (action != BWTechnicDrive || !outputs) return BWTechnicBindRequired;
    const int8_t neutral[4] = {0};
    BOOL moving = memcmp(outputs, neutral, sizeof(neutral)) != 0;
    if (moving && state != CBManagerStatePoweredOn) return BWTechnicBluetoothUnavailable;
    if (moving && !_bound) return BWTechnicBindRequired;

    uint64_t now = (uint64_t)(NSProcessInfo.processInfo.systemUptime * 1000.0);
    switch (mk40_program_command(&_programLease, now, moving)) {
        case MK40_PROGRAM_EXPIRED:
            [self expireProgram];
            return moving ? BWTechnicBindRequired : BWTechnicReady;
        case MK40_PROGRAM_STOP:
            [self stopAll];
            return BWTechnicReady;
        case MK40_PROGRAM_REFRESH:
            [_watchdog invalidate];
            _watchdog = [NSTimer timerWithTimeInterval:MK40_PROGRAM_TIMEOUT_MS / 1000.0
                                               target:self selector:@selector(programTimedOut:)
                                             userInfo:nil repeats:NO];
            [NSRunLoop.mainRunLoop addTimer:_watchdog forMode:NSRunLoopCommonModes];
            [self advertiseOutputs:outputs];
            break;
    }
    return BWTechnicReady;
}

- (void)resetRadio {
    [self cancelWatchdog];
    _bound = NO;
    _binding = NO;
    _programBindRequested = NO;
    [_pressed removeAllObjects];
    memset(_outputs, 0, sizeof(_outputs));
    _requestedPacket = nil;
    _startingPacket = nil;
    if (_radio.state == CBManagerStatePoweredOn) [_radio stopAdvertising];
    [self refreshControls];
}

- (void)resignActive:(NSNotification *)notification {
    BOOL wasBound = _bound;
    [self stopAll];
    _bound = NO;
    _binding = NO;
    _programBindRequested = NO;
    if (!wasBound) [self resetRadio];
    [self refreshControls];
    if (_radio.state == CBManagerStatePoweredOn) _status.text = @"Tap Bind to resume control.";
}

- (void)closePanel {
    [self stopAll];
    _bound = NO;
    _binding = NO;
    // Give the neutral advertisement time on air before relinquishing the panel.
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 300 * NSEC_PER_MSEC), dispatch_get_main_queue(), ^{
        [self resetRadio];
        self->_manual = NO;
    });
    [self dismissViewControllerAnimated:YES completion:nil];
}
@end

// The Settings panel and the program route own the same foreground advertiser.
static BWTechnicRemote *sharedRemote(void) {
    static BWTechnicRemote *remote;
    if (!remote) remote = [[BWTechnicRemote alloc] init];
    return remote;
}

// Main-thread bridge. Action values are shared with the Rust command.
int32_t bw_technic_program(int32_t action, const int8_t *outputs) {
    return [sharedRemote() programAction:action outputs:outputs];
}

bool bw_show_technic_remote(void) {
    for (UIScene *scene in UIApplication.sharedApplication.connectedScenes) {
        if (scene.activationState != UISceneActivationStateForegroundActive ||
            ![scene isKindOfClass:UIWindowScene.class]) continue;
        for (UIWindow *window in ((UIWindowScene *)scene).windows) {
            UIViewController *presenter = window.rootViewController;
            if (!window.isKeyWindow || !presenter) continue;
            while (presenter.presentedViewController) presenter = presenter.presentedViewController;
            if ([presenter isKindOfClass:UINavigationController.class] &&
                [((UINavigationController *)presenter).topViewController isKindOfClass:BWTechnicRemote.class]) {
                return true;
            }
            BWTechnicRemote *remote = sharedRemote();
            if (![remote beginManual]) return false;
            UINavigationController *panel = [[UINavigationController alloc] initWithRootViewController:remote];
            panel.modalPresentationStyle = UIModalPresentationFormSheet;
            panel.modalInPresentation = YES;
            [presenter presentViewController:panel animated:YES completion:nil];
            return true;
        }
    }
    return false;
}
