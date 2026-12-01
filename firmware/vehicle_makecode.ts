// MARK I / DRIVE FIRMWARE v3.0
// MakeCode extensions: bluetooth, https://github.com/DFRobot/pxt-motor
// M1 = LEFT track, M2 = RIGHT track
// Commands: V,F,25 / V,B,25 / V,L,25 / V,R,25 / V,STOP

const DRIVE_TIMEOUT_MS = 800
const LEFT_FORWARD = motor.Dir.CW
const RIGHT_FORWARD = motor.Dir.CCW

let driveActive = false
let lastDriveMessage = 0
let bluetoothReady = false

function opposite(dir: motor.Dir): motor.Dir {
    if (dir == motor.Dir.CW) {
        return motor.Dir.CCW
    }
    return motor.Dir.CW
}

function stopDrive() {
    motor.motorStop(motor.Motors.M1)
    motor.motorStop(motor.Motors.M2)
    driveActive = false
    basic.clearScreen()
}

function runDrive(left: number, right: number, speed: number) {
    let pwm = Math.round(speed * 255 / 100)
    let leftDirection = left > 0 ? LEFT_FORWARD : opposite(LEFT_FORWARD)
    let rightDirection = right > 0 ? RIGHT_FORWARD : opposite(RIGHT_FORWARD)
    motor.MotorRun(motor.Motors.M1, leftDirection, pwm)
    motor.MotorRun(motor.Motors.M2, rightDirection, pwm)
    lastDriveMessage = input.runningTime()
    driveActive = true
}

bluetooth.onBluetoothConnected(function () {
    bluetoothReady = true
    stopDrive()
    basic.showIcon(IconNames.Yes)
})

bluetooth.onBluetoothDisconnected(function () {
    bluetoothReady = false
    stopDrive()
    basic.showIcon(IconNames.No)
})

bluetooth.onUartDataReceived(serial.delimiters(Delimiters.NewLine), function () {
    let command = bluetooth.uartReadUntil(serial.delimiters(Delimiters.NewLine))
    command = command.trim()
    if (command == "V,STOP") {
        stopDrive()
        return
    }
    let parts = command.split(",")
    if (parts.length != 3 || parts[0] != "V") {
        return
    }
    let action = parts[1]
    let speed = parseInt(parts[2])
    if (!(speed >= 0 && speed <= 100)) {
        return
    }
    if (speed == 0) {
        stopDrive()
        return
    }
    if (action == "F") {
        runDrive(1, 1, speed)
        basic.showArrow(ArrowNames.North)
    } else if (action == "B") {
        runDrive(-1, -1, speed)
        basic.showArrow(ArrowNames.South)
    } else if (action == "L") {
        runDrive(-1, 1, speed)
        basic.showArrow(ArrowNames.West)
    } else if (action == "R") {
        runDrive(1, -1, speed)
        basic.showArrow(ArrowNames.East)
    }
})

bluetooth.startUartService()
stopDrive()
basic.showIcon(IconNames.SmallDiamond)

basic.forever(function () {
    if (driveActive && input.runningTime() - lastDriveMessage > DRIVE_TIMEOUT_MS) {
        stopDrive()
    }
    basic.pause(50)
})
